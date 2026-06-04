"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJSON } from "@/lib/client";

export function FollowButton({
  username,
  following,
}: {
  username: string;
  following: boolean;
}) {
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(following);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    try {
      const result = await postJSON<{ following: boolean }>("/api/follow", {
        username,
        action: isFollowing ? "unfollow" : "follow",
      });
      setIsFollowing(result.following);
      router.refresh();
    } catch {
      // Keep prior state on failure.
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      className={isFollowing ? "btn btn-ghost" : "btn"}
      onClick={toggle}
      disabled={busy}
    >
      {isFollowing ? "Following" : "Follow"}
    </button>
  );
}
