Files in this folder deal directly with an SQLite3 db via SQL.

All values must be passed as bound parameters (`?`) through `run`, `get` and `all` in server_ServerFrame.ts.

Never build SQL from user input.
