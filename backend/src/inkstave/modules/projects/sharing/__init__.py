"""Collaborators & sharing service (spec 33).

The single source of truth for *who can access a project and as what*. Membership
roles are stored here; the consistent capability guard across REST/WS/compile is
spec 34. These functions are transaction-bounded (the ``get_db_session``
dependency commits) and raise typed domain errors mapped to HTTP codes.

Access policy mirrors the project service (ADR 0007): a user who is not a member
of a project sees ``404`` (existence is not leaked); a member who is not the owner
gets ``403`` on owner-only operations.

This module is the public surface; the implementation is split across sibling
modules (``sharing_errors``, ``sharing_common``, ``sharing_members``,
``sharing_invites``) for readability. Import from here.
"""

from __future__ import annotations

from inkstave.modules.auth import generate_token, hash_token
from inkstave.modules.projects.sharing.common import (
    MemberInfo,
    membership_of,
    require_inviter,
    require_member,
    require_owner,
)
from inkstave.modules.projects.sharing.errors import (
    AlreadyMemberError,
    CannotChangeOwnerRoleError,
    CannotInviteError,
    InvalidRoleError,
    InviteEmailMismatchError,
    InviteGoneError,
    InviteNotFoundError,
    MemberNotFoundError,
    NotAMemberError,
    NotProjectOwnerError,
    OwnerCannotLeaveError,
    ShareLinkNotFoundError,
)
from inkstave.modules.projects.sharing.invites import (
    accept_invite,
    create_invite,
    decline_invite,
    get_invite_preview,
    list_invites,
    revoke_invite,
)
from inkstave.modules.projects.sharing.link_join import SharePreview, get_share_link_preview, join_share_link
from inkstave.modules.projects.sharing.links import (
    create_share_link,
    list_share_links,
    revoke_share_link,
)
from inkstave.modules.projects.sharing.members import (
    change_role,
    list_members,
    remove_member,
    transfer_ownership,
)

__all__ = [
    "AlreadyMemberError",
    "CannotChangeOwnerRoleError",
    "CannotInviteError",
    "InvalidRoleError",
    "InviteEmailMismatchError",
    "InviteGoneError",
    "InviteNotFoundError",
    "MemberInfo",
    "MemberNotFoundError",
    "NotAMemberError",
    "NotProjectOwnerError",
    "OwnerCannotLeaveError",
    "ShareLinkNotFoundError",
    "SharePreview",
    "accept_invite",
    "change_role",
    "create_invite",
    "create_share_link",
    "decline_invite",
    "generate_token",
    "get_invite_preview",
    "get_share_link_preview",
    "hash_token",
    "join_share_link",
    "list_invites",
    "list_members",
    "list_share_links",
    "membership_of",
    "remove_member",
    "require_inviter",
    "require_member",
    "require_owner",
    "revoke_invite",
    "revoke_share_link",
    "transfer_ownership",
]
