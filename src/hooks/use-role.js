import { useEffect, useState } from "react";
import { fetchRole } from "../services/profile";

// role is null until the profile has loaded
export function useRole() {
  const [state, setState] = useState({ role: null, error: "" });

  useEffect(() => {
    let active = true;
    fetchRole().then(
      (role) => active && setState({ role, error: "" }),
      (error) => active && setState({ role: null, error: error.message }),
    );
    return () => {
      active = false;
    };
  }, []);

  return state;
}
