import "dotenv/config";
import { Bot, InlineKeyboard } from "grammy";
import { askGemini } from "./ai.js";

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing. Add it to the environment variables.");
}

const bot = new Bot(token);

// Conversation pointers are kept in memory for this first MVP.
// They reset when the service restarts. Persistent storage comes in a later stage.
const conversations = new Map();

// Prevent two messages from the same chat from racing each other.
const queues = new Map();

function enqueue(chatId, task) {
  const previous = queues.get(chatId) ?? Promise.resolve();
  const current = previous.catch(() => {}).then(task);
  queues.set(chatId, current);

  return current.finally(() => {
    if (queues.get(chatId) === current) {
      queues.delete(chatId);
    }
  });
}

const menu = new InlineKeyboard()
  .text("💬 Начать диалог", "chat")
  .row()
  .text("🧹 Новый разговор", "reset")
  .text("ℹ️ Помощь", "help");

bot.command("start", async (ctx) => {
  await ctx.reply(
    "Привет! Я SAIHAN AI, твой личный ИИ-помощник.\n\nЗадавай вопрос обычным сообщением. Я помогу разобраться, придумать, написать или изучить что-то новое.",
    { reply_markup: menu }
  );
});

bot.command("help", async (ctx) => {
  await ctx.reply(
    "Как мной пользоваться:\n\n" +
    "• Просто напиши сообщение, и я отвечу.\n" +
    "• /new или /reset — начать разговор заново.\n" +
    "• /help — показать эту справку.\n\n" +
    "Пока я работаю с текстом. Голос, изображения, документы и постоянная память появятся на следующих этапах."
  );
});

bot.command("new", async (ctx) => {
  conversations.delete(ctx.chat.id);
  await ctx.reply("Новый разговор начат. Контекст предыдущего диалога сброшен. 🧹");
});

bot.command("reset", async (ctx) => {
  conversations.delete(ctx.chat.id);
  await ctx.reply("История текущего диалога сброшена. Начинаем с чистого листа.");
});

bot.callbackQuery("chat", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Напиши мне сообщение, и я отвечу. 💬");
});

bot.callbackQuery("reset", async (ctx) => {
  conversations.delete(ctx.chat.id);
  await ctx.answerCallbackQuery({ text: "Новый разговор начат" });
  await ctx.reply("Контекст сброшен. Можем начинать заново.");
});

bot.callbackQuery("help", async (ctx) => {
  await ctx.answerCallbackQuery();
  await ctx.reply("Просто отправь текстовое сообщение. Команды: /new, /reset, /help.");
});

bot.on("message:text", async (ctx) => {
  const chatId = ctx.chat.id;
  const userMessage = ctx.message.text.trim();

  if (!userMessage || userMessage.startsWith("/")) {
    return;
  }

  await enqueue(chatId, async () => {
    await ctx.replyWithChatAction("typing");

    try {
      const previousId = conversations.get(chatId);
      const result = await askGemini(userMessage, previousId);

      conversations.set(chatId, result.interactionId);

      const chunks = result.answer.match(/[\s\S]{1,3900}/g) ?? [result.answer];
      for (const chunk of chunks) {
        await ctx.reply(chunk);
      }
    } catch (error) {
      console.error("Message processing failed:", error);
      await ctx.reply(
        "Не получилось получить ответ от ИИ. Попробуй ещё раз чуть позже. Если ошибка повторяется, нужно проверить настройки Gemini API."
      );
    }
  });
});

bot.catch((error) => {
  console.error("Telegram bot error:", error);
});

bot.start({
  onStart: (botInfo) => {
    console.log(`SAIHAN AI is running as @${botInfo.username}`);
  }
});
