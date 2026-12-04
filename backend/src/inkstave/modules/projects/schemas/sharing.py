from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr

from inkstave.core.schemas import StrictModel
from inkstave.modules.projects.models.invite import InviteRole
from inkstave.modules.projects.models.membership import MembershipRole
from inkstave.modules.projects.models.share_link import ShareLinkRole

InviteRoleLiteral = Literal["editor", "viewer"]


class MemberRead(BaseModel):
    """A person with access to a project (owner or active member)."""

    user_id: UUID
    name: str
    email: str
    role: MembershipRole
    status: str
    via_link: bool = False


class MemberRoleUpdate(StrictModel):
    # Plain str so an attempt to set 'owner' reaches the service and returns a
    # domain 400 (the transfer endpoint is the only path to owner) rather than 422.
    role: str


class TransferRequest(StrictModel):
    to_user_id: UUID


class InviteCreate(StrictModel):
    email: EmailStr
    role: InviteRoleLiteral


class InviteRead(BaseModel):
    """A pending invite as listed to the owner and editors (no raw token)."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    email: str
    role: InviteRole
    status: str
    invited_by: UUID
    expires_at: datetime
    created_at: datetime


class InviteCreated(InviteRead):
    """The create-invite response — carries the raw token back to the inviter only."""

    token: str


class InvitePreview(BaseModel):
    """Public-ish preview shown on the accept-invite screen."""

    project_id: UUID
    project_name: str
    inviter_name: str
    role: InviteRole
    email: str


class AcceptResponse(BaseModel):
    project_id: UUID
    role: MembershipRole


ShareLinkRoleLiteral = Literal["viewer", "editor"]


class ShareLinkCreate(StrictModel):
    role: ShareLinkRoleLiteral


class ShareLinkRead(BaseModel):
    """An active share link as listed to the owner and editors."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    role: ShareLinkRole
    created_at: datetime
    # The join URL, or null for a link created before tokens were kept (rotate it to get one).
    url: str | None = None


class ShareLinkCreated(ShareLinkRead):
    """The create response: the raw token and the URL built from it."""

    token: str
    url: str


class SharePreview(BaseModel):
    """What a share link opens on: the project, its owner and the role the link grants."""

    project_id: UUID
    project_name: str
    owner_name: str
    role: ShareLinkRole
    already_member_role: MembershipRole | None


class ShareLinkJoined(BaseModel):
    project_id: UUID
    role: MembershipRole
