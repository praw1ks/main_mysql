// ==========================================
// ПОДКЛЮЧАЕМ БИБЛИОТЕКИ
// ==========================================
const TelegramBot = require('node-telegram-bot-api');
const mysql = require('mysql2');

// ==========================================
// ПОДКЛЮЧЕНИЕ К БАЗЕ ДАННЫХ (ТА ЖЕ, ЧТО И В ВЕБ-СЕРВЕРЕ)
// ==========================================
const connection = mysql.createConnection({
    host: 'localhost',      // Адрес сервера
    user: 'root',           // Имя пользователя
    password: '',           // Пароль (у вас пустой, как в коде сервера)
    database: 'chatbottests' // Имя базы из вашего сервера
});

// Подключаемся к БД
connection.connect((err) => {
    if (err) {
        console.error('❌ Ошибка подключения к БД:', err);
        return;
    }
    console.log('✅ Подключено к БД ChatBotTests');
});

// ==========================================
// НАСТРОЙКИ ТЕЛЕГРАМ БОТА
// ==========================================
// ⚠️ ЗАМЕНИТЕ НА ВАШ ТОКЕН!
const token = '8048096523:AAHrjDCLh1beONNivivmNuhE9teZqCySFYw';

const bot = new TelegramBot(token, {
    polling: true,
    request: {
        agentOptions: {
            keepAlive: true,
            family: 4
        }
    }
});

console.log('✅ Бот запущен!');

// ==========================================
// КОМАНДА /start
// ==========================================
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, 
        '👋 Привет! Я бот для работы с базой данных.\n\n' +
        '📋 Доступные команды:\n' +
        '/help - список команд\n' +
        '/site - сайт Octagon\n' +
        '/creator - создатель бота\n' +
        '/randomItem - случайный предмет из БД\n' +
        '/getItemByID <id> - найти предмет по ID\n' +
        '/deleteItem <id> - удалить предмет по ID'
    );
});

// ==========================================
// КОМАНДА /help
// ==========================================
bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId,
        '📋 *Список команд:*\n\n' +
        '/help - показать этот список\n' +
        '/site - ссылка на сайт Octagon\n' +
        '/creator - кто создал бота\n' +
        '/randomItem - случайный предмет из БД\n' +
        '/getItemByID 5 - показать предмет с ID 5\n' +
        '/deleteItem 5 - удалить предмет с ID 5',
        { parse_mode: 'Markdown' }
    );
});


// ==========================================
// КОМАНДА /site
// ==========================================
bot.onText(/\/site/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '🌐 *Сайт Octagon:* https://octagon.it', { parse_mode: 'Markdown' });
});

// ==========================================
// КОМАНДА /creator
// ⚠️ ЗАМЕНИТЕ НА ВАШЕ ФИО
// ==========================================
bot.onText(/\/creator/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '👨‍💻 *Создатель бота:* Литвиненко Егор Александрович', { parse_mode: 'Markdown' });
});

// ==========================================
// КОМАНДА /randomItem - случайный предмет
// Возвращает: (ID) - NAME: DESC
// ==========================================
bot.onText(/\/randomItem/, (msg) => {
    const chatId = msg.chat.id;
    
    // В таблице items поле description называется `desc` (с кавычками)
    connection.query("SELECT * FROM items ORDER BY RAND() LIMIT 1", (err, results) => {
        if (err) {
            console.error(err);
            bot.sendMessage(chatId, '❌ Ошибка при получении данных из БД');
            return;
        }
        
        if (results.length === 0) {
            bot.sendMessage(chatId, '📭 В базе данных нет предметов');
            return;
        }
        
        const item = results[0];
        // У вас в таблице поле description называется `desc`
        const description = item.desc || 'нет описания';
        const message = `🎲 *Случайный предмет:*\n(${item.id}) - ${item.name}: ${description}`;
        bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    });
});

// ==========================================
// КОМАНДА /getItemByID - найти по ID
// Пример: /getItemByID 5
// Возвращает: (ID) - NAME: DESC
// ==========================================
bot.onText(/\/getItemByID (\d+)/, (msg, match) => {
    const chatId = msg.chat.id;
    const id = match[1];
    
    connection.query("SELECT * FROM items WHERE id = ?", [id], (err, results) => {
        if (err) {
            bot.sendMessage(chatId, '❌ Ошибка БД');
            return;
        }
        
        if (results.length === 0) {
            bot.sendMessage(chatId, `❌ Предмет с ID ${id} не найден`);
            return;
        }
        
        const item = results[0];
        const description = item.desc || 'нет описания';
        const message = `🔍 *Найден предмет:*\n(${item.id}) - ${item.name}: ${description}`;
        bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    });
});

// ==========================================
// КОМАНДА /deleteItem - удалить по ID
// Пример: /deleteItem 5
// ==========================================
bot.onText(/\/deleteItem (\d+)/, (msg, match) => {
    const chatId = msg.chat.id;
    const id = match[1];
    
    // Сначала проверяем, существует ли предмет
    connection.query("SELECT * FROM items WHERE id = ?", [id], (err, results) => {
        if (err) {
            bot.sendMessage(chatId, '❌ Ошибка БД');
            return;
        }
        
        if (results.length === 0) {
            bot.sendMessage(chatId, `❌ Ошибка: предмет с ID ${id} не существует`);
            return;
        }
        
        // Если существует — удаляем
        connection.query("DELETE FROM items WHERE id = ?", [id], (err2) => {
            if (err2) {
                bot.sendMessage(chatId, '❌ Ошибка при удалении');
                return;
            }
            bot.sendMessage(chatId, `✅ Удачно! Предмет с ID ${id} удалён`);
        });
    });
});