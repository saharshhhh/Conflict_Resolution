# Harmony Mediator

This project is a real-time conflict mediation tool that uses AI to analyze audio and video streams, providing insights into the emotional state of participants and offering interventions to de-escalate tense situations.

## Deployment

This project is deployed using a combination of Vercel for the frontend and Render for the backend.

### Frontend (Vercel)

The frontend is a React application located in the `harmonyai` directory. To deploy to Vercel, follow these steps:

1.  **Connect your Git repository to Vercel.**
2.  **Configure the project:**
    *   **Framework Preset:** `Vite`
    *   **Root Directory:** `harmonyai`
    *   **Build Command:** `npm run build`
    *   **Output Directory:** `dist`
3.  **Deploy!**

### Backend (Render)

The backend is a FastAPI application located in the `server` directory. It's configured for deployment using the `render.yaml` file in the root directory. To deploy to Render, follow these steps:

1.  **Create a new Blueprint Instance on Render.**
2.  **Connect your Git repository.**
3.  **Render will automatically detect and use the `render.yaml` file for deployment.**
4.  **Configure the required environment variables in the Render dashboard.** These are documented in the `server/.env.example` file.
5.  **Deploy!**
