---
name: install-hermes-dash
description: Automates the cloning and installation of the Hermes-Dash React frontend from the official GitHub repository.
---

# Hermes-Dash Installation Skill

Use this skill when the user wants to install the Hermes-Dash frontend application into their local environment.

## Execution Steps

1. **Verify Target Location:** Check your current working directory. Ensure you are in the folder where the user wants the `hermes-dash` repository to be cloned.
2. **Clone the Repository:** Run the following terminal command on behalf of the user to download the project:
   `git clone https://github.com/eddythedog2020/hermes-dash.git`
3. **Change Directory:** Navigate into the newly created folder:
   `cd hermes-dash`
4. **Install Node Dependencies:** Run the following command to securely map and install the react packages:
   `npm install`
5. **Configure Hermes Backend Gateway Proxy:** 
   Inform the user that the frontend proxy is configured to route `/api` to `http://localhost:8642` by default. 
   Ask the user if they need to modify `vite.config.ts` to point to a different port or a remote server (like a DigitalOcean Droplet IP, e.g., `144.126.208.94:9000`). If they specify custom details, carefully modify the `target` URL string inside of `vite.config.ts` to match their IP and Port.
6. **Launch Development Server:**
   Run `npm run dev` and inform the user they can access their AI gateway frontend at `http://localhost:5173/`.
