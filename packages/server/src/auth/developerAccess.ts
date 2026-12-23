export class DeveloperAccess {
  readonly usernames: readonly string[];
  private readonly known: ReadonlySet<string>;

  constructor(usernames: readonly string[] = []) {
    this.usernames = usernames;
    this.known = new Set(usernames.map((username) => username.toLowerCase()));
  }

  allows(username: string): boolean {
    return this.known.has(username.toLowerCase());
  }
}
