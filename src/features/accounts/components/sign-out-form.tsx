import { signOutAction } from "../actions";

export function SignOutForm() {
  return (
    <form action={signOutAction}>
      <button type="submit" className="btn btn-outline btn-sm">
        Sign out
      </button>
    </form>
  );
}
