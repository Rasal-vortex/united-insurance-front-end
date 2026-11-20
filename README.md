# United Insurance CRM MVP

The frontend uses Next.js App Router, React, and JavaScript. The prototype API remains in the Express server and shares its process with Next.js.

## Run locally

```bash
npm install
npm run dev
```

The dev server binds to `0.0.0.0`, so it is available both on this computer and to other devices on the same network:

- This computer: `http://localhost:3000`
- Another device: `http://<this-computer's-IPv4-address>:3000`

On Windows, find the computer's IPv4 address with `ipconfig` (look under the active Wi-Fi or Ethernet adapter). Use that address on the other device, and make sure Windows Firewall allows Node.js on your private network. Both devices must be on the same network. The IP can change when the network reconnects.

To create a production build, run `npm run build`, then `npm start`.

The existing screens are in `src/screens`; the shared shell and dialogs are in `src/components`. `src/App.jsx` currently routes between those screens. Next.js loads the client app through `src/app/[[...path]]/page.jsx`. Frontend API calls are in `src/services` and `src/lib/api-client.js`; they use `NEXT_PUBLIC_API_BASE_URL` to connect to the backend.

When the backend runs separately, set `NEXT_PUBLIC_API_BASE_URL` to the `Local` URL printed by `npm run dev` in the backend project. Its port may increment when the configured port is occupied. Restart the frontend after changing this variable. When frontend and API share the same server, leave it unset.
