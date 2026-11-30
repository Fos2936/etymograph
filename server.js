// @ts-check
const express = require('express');
///** @type {import('mssql')} */
const sql = require('mssql/msnodesqlv8');

const app = express();
const port = 3000;

const dbConfig = {
    connectionString: 'Driver={ODBC Driver 17 for SQL Server};Server=DESKTOP-U6K9K4I\\SQLEXPRESS;Database=EtymographDB;Trusted_Connection=yes;'
};

const poolPromise = new sql.ConnectionPool(/** @type {any} */ (dbConfig))
    .connect()
    .then(pool => {
        console.log('Подключено к EtymographDB');
        return pool;
    });

app.use(express.static('public'));

app.get('/api/graph', async (req, res) => {
    try {
        const pool = await poolPromise;
        const [nodesResult, linksResult] = await Promise.all([
            pool.request().query`SELECT * FROM v_node_card`,
            pool.request().query`SELECT * FROM v_link_card`
        ]);

        res.json({
            nodes: nodesResult.recordset,
            links: linksResult.recordset
        });
    } catch (err) {
        res.status(500).json({ error: String(err) });
    }
});

app.listen(port, () => {
    console.log(`Сервер запущен: http://localhost:${port}`);
});
