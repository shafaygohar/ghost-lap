import type { Account } from "../online/account";
import { showGoogleButton } from "../online/google";
import { ServerSaysNo } from "../online/server";

type Page = "sign-in" | "nickname" | "player" | "delete";

const TITLES: Record<Page, string> = {
  "sign-in": "Sign in",
  nickname: "Choose a nickname",
  player: "Your account",
  delete: "Delete your account?",
};

/** The window for signing in, the nickname and deleting the account. It shows one page at a time. */
export class AccountWindow {
  private readonly dialog: HTMLDialogElement;
  private readonly account: Account;
  private readonly title: HTMLElement;
  private readonly message: HTMLElement;
  private readonly nickname: HTMLInputElement;
  /** Google's proof, kept while a new player chooses a nickname. Null when a player changes theirs. */
  private credential: string | null = null;

  /** OnClose is called when the window is gone, so the menu can take the keys back. */
  constructor(dialog: HTMLDialogElement, account: Account, onClose: () => void) {
    this.dialog = dialog;
    this.account = account;
    this.title = dialog.querySelector("h2")!;
    this.message = dialog.querySelector(".message")!;
    this.nickname = dialog.querySelector("input")!;

    this.onClick(".rename", () => this.askNickname(null));
    this.onClick(".sign-out", () => {
      account.signOut();
      dialog.close();
    });
    this.onClick(".delete", () => this.show("delete"));
    this.onClick(".delete-now", () => this.run(() => account.delete()));
    this.onClick(".keep", () => this.show("player"));
    this.onClick(".close", () => dialog.close());
    dialog.querySelector("form")!.addEventListener("submit", (event) => {
      event.preventDefault(); // Otherwise the browser would load the page again.
      this.saveNickname();
    });
    dialog.addEventListener("close", () => {
      this.credential = null;
      onClose();
    });
    // Letters typed here must not reach the game, where M switches off the sound.
    dialog.addEventListener("keydown", (event) => event.stopPropagation());
  }

  open(): void {
    this.show(this.account.player === null ? "sign-in" : "player");
    this.dialog.showModal();
    if (this.account.player === null) {
      this.addGoogleButton();
    }
  }

  private show(page: Page): void {
    this.title.textContent = TITLES[page];
    this.message.textContent = "";
    this.dialog.querySelector(".player-name")!.textContent = this.account.player?.nickname ?? "";
    for (const element of this.dialog.querySelectorAll<HTMLElement>("[data-page]")) {
      element.hidden = element.dataset.page !== page;
    }
  }

  private async addGoogleButton(): Promise<void> {
    const place = this.dialog.querySelector<HTMLElement>(".google")!;
    try {
      await showGoogleButton(place, (credential) => this.handleGoogle(credential));
    } catch (error) {
      console.error(error);
      this.message.textContent = "Google's sign-in can't be loaded. You can still drive.";
    }
  }

  /** Google confirmed who the player is. Now the server decides if they are new. */
  private handleGoogle(credential: string): void {
    this.run(async () => {
      const known = await this.account.signIn(credential);
      if (!known) {
        this.askNickname(credential);
      }
      return known;
    });
  }

  private askNickname(credential: string | null): void {
    this.credential = credential;
    this.nickname.value = this.account.player?.nickname ?? "";
    this.show("nickname");
    this.nickname.select();
  }

  private saveNickname(): void {
    const { credential, nickname } = this;
    this.run(() =>
      credential === null ? this.account.rename(nickname.value) : this.account.signIn(credential, nickname.value),
    );
  }

  /** Waits for the server with the buttons switched off. Closes the window, unless the action returns false. */
  private async run(action: () => Promise<boolean | void>): Promise<void> {
    const buttons = this.dialog.querySelectorAll<HTMLButtonElement>("button:not(.close)");
    buttons.forEach((button) => (button.disabled = true));
    this.message.textContent = "One moment…";
    try {
      if ((await action()) !== false) {
        this.dialog.close();
      }
    } catch (error) {
      this.message.textContent =
        error instanceof ServerSaysNo ? error.message : "The server can't be reached. Try again later.";
    }
    buttons.forEach((button) => (button.disabled = false));
  }

  private onClick(selector: string, action: () => void): void {
    this.dialog.querySelector(selector)!.addEventListener("click", action);
  }
}
