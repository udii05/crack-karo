from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..ai import get_provider
from ..database import get_db
from ..deps import get_current_user
from ..documents import extract_text
from ..models import (
    Project,
    ProjectPracticeMessage,
    ProjectPracticeSession,
    User,
)
from ..schemas import (
    ProjectAnswerRequest,
    ProjectCreate,
    ProjectExtractOut,
    ProjectMessageOut,
    ProjectOut,
    ProjectSessionOut,
    ProjectSessionSummaryOut,
    ProjectUpdate,
)

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.get("", response_model=list[ProjectOut])
def list_projects(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    projects = (
        db.query(Project)
        .filter(Project.user_id == user.id)
        .order_by(Project.updated_at.desc())
        .all()
    )
    return [_project_out(db, project) for project in projects]


@router.post("", response_model=ProjectOut, status_code=201)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = Project(
        user_id=user.id,
        title=payload.title.strip(),
        details=payload.details.strip(),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return _project_out(db, project)


@router.post("/extract", response_model=ProjectExtractOut)
async def extract_project_document(
    file: UploadFile = File(...),
    _user: User = Depends(get_current_user),
):
    raw = await file.read()
    if len(raw) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 5 MB)")

    try:
        text = extract_text(raw, file.filename or "project.txt")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    text = text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Could not read text from this file")

    return ProjectExtractOut(
        text=text[:50000],
        filename=file.filename or "project.txt",
        word_count=len(text.split()),
    )


@router.get("/sessions/{session_id}", response_model=ProjectSessionOut)
def get_project_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _own_session(db, session_id, user.id)
    return _session_out(db, session)


@router.post(
    "/sessions/{session_id}/answer",
    response_model=ProjectSessionOut,
)
def answer_project_session(
    session_id: str,
    payload: ProjectAnswerRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _own_session(db, session_id, user.id)
    if session.status != "active":
        raise HTTPException(status_code=400, detail="This practice session has ended")

    project = session.project
    answer = payload.answer.strip()
    if not answer:
        raise HTTPException(status_code=400, detail="Answer cannot be empty")

    try:
        last_sequence = (
            db.query(func.max(ProjectPracticeMessage.sequence))
            .filter(ProjectPracticeMessage.session_id == session.id)
            .scalar()
            or 0
        )
        db.add(
            ProjectPracticeMessage(
                session_id=session.id,
                sequence=last_sequence + 1,
                role="user",
                content=answer,
            )
        )
        db.flush()
        history = _history_text(db, session.id)
        question = get_provider().project_question(
            project.title,
            project.details,
            history,
        ).strip()
        if not question:
            raise HTTPException(status_code=502, detail="The AI did not return a question")
        db.add(
            ProjectPracticeMessage(
                session_id=session.id,
                sequence=last_sequence + 2,
                role="assistant",
                content=question,
            )
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    return _session_out(db, session)


@router.post("/sessions/{session_id}/end", response_model=ProjectSessionOut)
def end_project_session(
    session_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    session = _own_session(db, session_id, user.id)
    if session.status == "active":
        session.status = "ended"
        session.ended_at = datetime.now(timezone.utc)
        db.commit()
    return _session_out(db, session)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return _project_out(db, _own_project(db, project_id, user.id))


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = _own_project(db, project_id, user.id)
    changes = payload.model_dump(exclude_unset=True)
    if "title" in changes and changes["title"] is not None:
        project.title = changes["title"].strip()
    if "details" in changes and changes["details"] is not None:
        project.details = changes["details"].strip()
    db.commit()
    db.refresh(project)
    return _project_out(db, project)


@router.delete("/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = _own_project(db, project_id, user.id)
    db.delete(project)
    db.commit()
    return None


@router.post("/{project_id}/sessions", response_model=ProjectSessionOut, status_code=201)
def start_project_session(
    project_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = _own_project(db, project_id, user.id)
    if len(project.details.strip()) < 20:
        raise HTTPException(status_code=400, detail="Add more project details first")

    try:
        question = get_provider().project_question(project.title, project.details)
    except Exception:
        raise

    if not question.strip():
        raise HTTPException(status_code=502, detail="The AI did not return a question")

    session = ProjectPracticeSession(project_id=project.id, status="active")
    db.add(session)
    db.flush()
    db.add(
        ProjectPracticeMessage(
            session_id=session.id,
            sequence=1,
            role="assistant",
            content=question.strip(),
        )
    )
    db.commit()
    return _session_out(db, session)


@router.get("/{project_id}/sessions", response_model=list[ProjectSessionSummaryOut])
def list_project_sessions(
    project_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = _own_project(db, project_id, user.id)
    sessions = (
        db.query(ProjectPracticeSession)
        .filter(ProjectPracticeSession.project_id == project.id)
        .order_by(ProjectPracticeSession.started_at.desc())
        .all()
    )
    result = []
    for session in sessions:
        count = (
            db.query(func.count(ProjectPracticeMessage.id))
            .filter(ProjectPracticeMessage.session_id == session.id)
            .scalar()
            or 0
        )
        result.append(
            ProjectSessionSummaryOut(
                id=session.id,
                status=session.status,
                started_at=session.started_at,
                ended_at=session.ended_at,
                message_count=count,
            )
        )
    return result


# ---------- helpers ----------
def _own_project(db: Session, project_id: str, user_id: str) -> Project:
    project = db.get(Project, project_id)
    if not project or project.user_id != user_id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


def _own_session(
    db: Session, session_id: str, user_id: str
) -> ProjectPracticeSession:
    session = db.get(ProjectPracticeSession, session_id)
    if not session or session.project.user_id != user_id:
        raise HTTPException(status_code=404, detail="Practice session not found")
    return session


def _project_out(db: Session, project: Project) -> ProjectOut:
    session_count = (
        db.query(func.count(ProjectPracticeSession.id))
        .filter(ProjectPracticeSession.project_id == project.id)
        .scalar()
        or 0
    )
    last_practiced_at = (
        db.query(func.max(ProjectPracticeSession.started_at))
        .filter(ProjectPracticeSession.project_id == project.id)
        .scalar()
    )
    return ProjectOut(
        id=project.id,
        title=project.title,
        details=project.details,
        created_at=project.created_at,
        updated_at=project.updated_at,
        session_count=session_count,
        last_practiced_at=last_practiced_at,
    )


def _session_out(db: Session, session: ProjectPracticeSession) -> ProjectSessionOut:
    messages = (
        db.query(ProjectPracticeMessage)
        .filter(ProjectPracticeMessage.session_id == session.id)
        .order_by(ProjectPracticeMessage.sequence.asc(), ProjectPracticeMessage.created_at.asc())
        .all()
    )
    return ProjectSessionOut(
        id=session.id,
        project_id=session.project_id,
        status=session.status,
        started_at=session.started_at,
        ended_at=session.ended_at,
        messages=[ProjectMessageOut.model_validate(message) for message in messages],
    )


def _history_text(db: Session, session_id: str) -> str:
    messages = (
        db.query(ProjectPracticeMessage)
        .filter(ProjectPracticeMessage.session_id == session_id)
        .order_by(ProjectPracticeMessage.sequence.asc(), ProjectPracticeMessage.created_at.asc())
        .all()
    )
    lines = []
    for message in messages[-30:]:
        label = "Interviewer" if message.role == "assistant" else "Candidate"
        lines.append(f"{label}: {message.content}")
    return "\n\n".join(lines)
