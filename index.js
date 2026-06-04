const express = require('express');
const mysql = require('mysql2');

// 2. НАСТРАИВАЕМ ПРИЛОЖЕНИЕ
const app = express();
// --- Важное исправление для POST запросов из браузера ---
// Без этой строчки данные из ссылки (?name=...&desc=...) не будут доходить
app.use(express.urlencoded({ extended: true }));

// 3. ПОДКЛЮЧАЕМСЯ К БАЗЕ ДАННЫХ
// Здесь пароль пустой, потому что в XAMPP по умолчанию у root нет пароля.
// Если вы ставили пароль, напишите его здесь.
const connection = mysql.createConnection({
    host: 'localhost',     // Адрес сервера (ваш компьютер)
    user: 'root',          // Имя пользователя
    password: '',          // Пароль (по умолчанию пустая строка)
    database: 'ChatBotTests' // Имя нашей базы
});

// Проверяем, всё ли ок с подключением
connection.connect((err) => {
    if (err) {
        console.error('Ошибка подключения к БД: ', err.stack);
        return;
    }
    console.log('✅ Успешно подключено к БД ChatBotTests');
});

// =======================================================
// 4. ПИШЕМ НАШИ МАРШРУТЫ (РОУТЕРЫ)
// =======================================================

// --- А) ПОЛУЧИТЬ ВСЕ ВЕЩИ (GET /getAllItems) ---
// Задание 1.d.1
app.get('/getAllItems', (req, res) => {
    // SQL запрос: "Выбери всё из таблицы items"
    const sql = 'SELECT * FROM items';
    
    connection.query(sql, (error, results) => {
        if (error) {
            // Если ошибка сервера (например, база упала) -> возвращаем null, как просили
            // В задании 1.e сказано: при неправильных входных параметрах возвращается null.
            // Ошибка запроса — это и есть проблема на входе/внутри.
            return res.json(null);
        }
        // Если всё хорошо, отправляем массив объектов. Если массив пуст, отправится [].
        res.json(results);
    });
});

// --- Б) ДОБАВИТЬ ВЕЩЬ (POST /addItem) ---
// Задание 1.d.2
app.post('/addItem', (req, res) => {
    // Берем параметры из ссылки (то, что после ?name=...)
    // В задании ссылка выглядит так: /addItem?name=TEXT&desc=TEXT2
    const itemName = req.query.name;
    const itemDesc = req.query.desc;

    // Валидация (проверка): если name или desc пустые (неправильные параметры)
    if (!itemName || !itemDesc) {
        // Пункт 1.e: при неправильных входных параметрах -> null
        return res.json(null);
    }

    // SQL запрос на вставку. ? — это "дырки", куда мы безопасно подставим наши значения.
    const sql = 'INSERT INTO items (name, `desc`) VALUES (?, ?)';
    
    connection.query(sql, [itemName, itemDesc], (error, result) => {
        if (error) {
            console.log("Ошибка добавления:", error);
            return res.json(null);
        }
        // Если добавили успешно, то по заданию 1.e нужно вернуть обновленный объект.
        // Но задача обновить объект — это для updateItem. Для addItem обычно возвращают новый id.
        // Однако, условие для addItem не конкретизирует возврат, просто "возвращает null при ошибке".
        // Логично вернуть только что созданную запись.
        const newItem = { id: result.insertId, name: itemName, desc: itemDesc };
        res.json(newItem);
    });
});

// --- В) УДАЛИТЬ ВЕЩЬ (POST /deleteItem) ---
// Задание 1.d.3
app.post('/deleteItem', (req, res) => {
    // Получаем id из ссылки (req.query, потому что параметры в URL)
    const itemId = req.query.id;

    // Проверяем: если id нет или это не число
    if (!itemId || isNaN(itemId)) {
        return res.json(null); // Пункт 1.e: неправильные параметры
    }

    // Сначала проверим, существует ли такой id, чтобы вернуть {} если нет
    const findSql = 'SELECT * FROM items WHERE id = ?';
    connection.query(findSql, [itemId], (findErr, findResult) => {
        if (findErr) {
            return res.json(null);
        }
        // Если объекта не нашлось -> пустой объект {}
        if (findResult.length === 0) {
            return res.json({});
        }

        // Если нашли, то удаляем
        const deleteSql = 'DELETE FROM items WHERE id = ?';
        connection.query(deleteSql, [itemId], (deleteErr) => {
            if (deleteErr) {
                return res.json(null);
            }
            // Успешно удалили. Возвращаем объект, который удалили (по аналогии с update)
            // Или можно вернуть { success: true }. Но следуя логике, возвращаем старый объект.
            res.json(findResult[0]);
        });
    });
});

// --- Г) ОБНОВИТЬ ВЕЩЬ (POST /updateItem) ---
// Задание 1.d.4
app.post('/updateItem', (req, res) => {
    const itemId = req.query.id;
    const newName = req.query.name;
    const newDesc = req.query.desc;

    // Проверка: если нет id, или нет name/desc, или id не число
    if (!itemId || isNaN(itemId) || !newName || !newDesc) {
        return res.json(null);
    }

    // Сначала находим старую запись, чтобы вернуть обновленный объект позже
    const findSql = 'SELECT * FROM items WHERE id = ?';
    connection.query(findSql, [itemId], (findErr, findResult) => {
        if (findErr) {
            return res.json(null);
        }
        // Если объекта не нашлось -> пустой объект {}
        if (findResult.length === 0) {
            return res.json({});
        }

        // Обновляем запись
        const updateSql = 'UPDATE items SET name = ?, `desc` = ? WHERE id = ?';
        connection.query(updateSql, [newName, newDesc, itemId], (updateErr) => {
            if (updateErr) {
                return res.json(null);
            }
            // Обновленный объект: старый id + новые имя и описание
            const updatedItem = { id: parseInt(itemId), name: newName, desc: newDesc };
            res.json(updatedItem);
        });
    });
});

// 5. ЗАПУСКАЕМ СЕРВЕР
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен! Откройте браузер и введите http://localhost:${PORT}/getAllItems`);
});