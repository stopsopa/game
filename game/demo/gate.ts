/**
 * Password form in front of the demo page. The password is in game/settings.json, an empty one turns the form off.
 *
 * The page is static (GitHub Pages), there is no server to check anything, so this only keeps casual visitors out:
 * settings.json with the password can be opened by its url, like every other file of the game.
 */
import { loadSettings } from "../settings.ts";

/** Accepted password is remembered here, after a change of the password everybody is asked again. */
const STORAGE_KEY = "game-gate";

// storage can be blocked by the browser: then the password is asked every time
function isRemembered(password: string): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === password;
  } catch {
    return false;
  }
}

function remember(password: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, password);
  } catch {
    // nothing to do
  }
}

export type GateOptions = {
  form: HTMLFormElement;
  /** element of the input which gets data-error */
  field: HTMLElement;
  input: HTMLInputElement;
  /** hidden until the password is accepted */
  content: HTMLElement;
};

/** Resolves when the visitor may see the content. */
export async function unlock({ form, field, input, content }: GateOptions): Promise<void> {
  const { password } = await loadSettings();
  if (password !== "" && !isRemembered(password)) {
    form.hidden = false;
    input.focus();
    await new Promise<void>((resolve) => {
      const setError = (isWrong: boolean): void => {
        field.toggleAttribute("data-error", isWrong);
        if (isWrong) {
          input.setAttribute("aria-invalid", "true");
          input.setAttribute("aria-describedby", "password-error");
        } else {
          input.removeAttribute("aria-invalid");
          input.removeAttribute("aria-describedby");
        }
      };
      input.addEventListener("input", () => setError(false));
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (input.value === password) {
          remember(password);
          resolve();
        } else {
          setError(true);
          input.select();
        }
      });
    });
    form.hidden = true;
  }
  content.hidden = false;
}
