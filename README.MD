# Deno

A small API that is a URL Shortener Service that is from the Deno Docs. This project is just an example in exploring what can be done with Deno.

There are unit tests which uses a function to create requests that use localhost. The requests are sent to the API.

The server is run by `Deno.serve()` which starts an HTTP server with zero configuration.

Zed appears to complain about `Deno` as it can't find it. Using a VSCode based editor (like Cursor) works with the use of the [Denoland](https://marketplace.cursorapi.com/items/?itemName=denoland.vscode-deno) extension installed.

Tests can be run via `Deno test`

This can be run via `Deno task dev`