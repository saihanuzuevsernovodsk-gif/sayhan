# SAIHAN AI

A personal AI assistant for Telegram powered by Google Gemini.

## Current MVP

- Telegram bot with /start, /help, /new and /reset commands
- Gemini text responses
- Per-chat conversation continuation
- Basic error handling and message chunking

## Requirements

- Node.js 22+
- Telegram bot token from @BotFather
- Gemini API key from Google AI Studio

## Run locally

1. Install dependencies:

   `npm install`

2. Copy `.env.example` to `.env` and fill in your keys.

3. Start the bot:

   `npm start`

## Environment variables

- `TELEGRAM_BOT_TOKEN`: token created with Telegram's @BotFather
- `GEMINI_API_KEY`: API key from Google AI Studio
- `GEMINI_MODEL`: optional model override; defaults to `gemini-3.8-flash`

Never commit `.env` or expose API keys in source code.

## Hosting

Deploy as a Node.js web service/worker with the service root directory set to `saihan-ai`. Set the start command to `npm start` and add the environment variables in the hosting dashboard.

## Current limitation

Conversation pointers are stored in process memory and are lost when the service restarts. Persistent database-backed memory is planned for a later version.
