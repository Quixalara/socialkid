"use client";

import { useEffect } from "react";
import { incrementProfileViewAction } from "@/app/actions";

export function ViewTracker({ profileId }: { profileId: string }) {
  useEffect(() => {
    // We call the server action to increment the view
    // This is safe because the action checks if the user is viewing their own profile
    void incrementProfileViewAction(profileId);
  }, [profileId]);

  return null;
}
