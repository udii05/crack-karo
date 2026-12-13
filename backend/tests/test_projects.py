import uuid

from fastapi.testclient import TestClient

from app.ai.mock import MockProvider
from app.database import SessionLocal
from app.main import app
from app.models import Project, User
from app.routers import projects as projects_router

client = TestClient(app)


def test_project_corner_flow(monkeypatch):
    monkeypatch.setattr(projects_router, "get_provider", lambda: MockProvider())

    email = f"project-{uuid.uuid4().hex[:12]}@example.com"
    try:
        registered = client.post(
            "/api/auth/register",
            json={"email": email, "password": "secret123", "full_name": "Project User"},
        )
        assert registered.status_code == 201
        csrf = client.cookies.get("copilot_csrf")
        assert csrf

        project_response = client.post(
            "/api/projects",
            headers={"X-CSRF-Token": csrf},
            json={
                "title": "Hackathon project",
                "details": (
                    "A FastAPI and Next.js service that helps candidates practice "
                    "project interviews with project-specific follow-up questions."
                ),
            },
        )
        assert project_response.status_code == 201
        project_id = project_response.json()["id"]

        started = client.post(
            f"/api/projects/{project_id}/sessions",
            headers={"X-CSRF-Token": csrf},
        )
        assert started.status_code == 201
        session = started.json()
        session_id = session["id"]
        assert session["messages"][0]["role"] == "assistant"
        assert session["messages"][0]["content"]

        answered = client.post(
            f"/api/projects/sessions/{session_id}/answer",
            headers={"X-CSRF-Token": csrf},
            json={"answer": "I built the API and the Next.js dashboard."},
        )
        assert answered.status_code == 200
        assert len(answered.json()["messages"]) == 3
        assert answered.json()["messages"][1]["role"] == "user"

        ended = client.post(
            f"/api/projects/sessions/{session_id}/end",
            headers={"X-CSRF-Token": csrf},
        )
        assert ended.status_code == 200
        assert ended.json()["status"] == "ended"

        listed = client.get("/api/projects")
        assert listed.status_code == 200
        item = next(project for project in listed.json() if project["id"] == project_id)
        assert item["session_count"] == 1

        deleted = client.delete(
            f"/api/projects/{project_id}", headers={"X-CSRF-Token": csrf}
        )
        assert deleted.status_code == 204
    finally:
        db = SessionLocal()
        user = db.query(User).filter(User.email == email).first()
        if user:
            db.query(Project).filter(Project.user_id == user.id).delete(
                synchronize_session=False
            )
            db.delete(user)
            db.commit()
        db.close()
