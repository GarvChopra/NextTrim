# Deploy NextTrim on Render

Create a [Render Web Service](https://render.com/docs/web-services) from the main branch and select the [Docker runtime](https://render.com/docs/docker). Use the repository root and the included Dockerfile. Leave the Docker Command override empty so the image runs node server.mjs. The image installs FFmpeg and FFprobe alongside Node 24.

The failed deploy used a Python Gunicorn start command. If the existing service cannot switch to Docker, create a Docker Web Service and verify it before retiring the old one. Deploy a commit that includes the Dockerfile and confirm the deploy log shows its SHA. Render supplies PORT and RENDER_EXTERNAL_HOSTNAME. Check the homepage, sample playback and an MP4 export on the assigned onrender.com URL.

Use the service environment settings for any optional AI credentials. Keep them out of the image and repository. For public evaluation, credentials can be left unset. Uploaded audio is processed by the hosted encoder for exports. The encoder handles one job at a time.

The canonical origin is https://nexttrim.in. Both the apex domain and www.nexttrim.in support same-origin requests alongside the assigned Render hostname. Configure the custom domains and TLS in Render before directing traffic to the service.
