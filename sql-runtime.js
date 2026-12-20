// Shared by the browser worker and the native curriculum checker.
// sqlite3.complete_statement respects quoted semicolons, comments, and triggers.
export const SQL_EXECUTION = `
import sqlite3 as _sql_driver
rows, columns, statements_run = [], [], 0
def _execute_sql_statement(statement):
    global rows, columns, statements_run
    cursor = connection.execute(statement)
    statements_run += 1
    if cursor.description is not None:
        columns = [column[0] for column in cursor.description]
        rows = cursor.fetchall()
_sql_buffer = ""
for _character in __sql__:
    _sql_buffer += _character
    if _character == ";" and _sql_driver.complete_statement(_sql_buffer):
        _execute_sql_statement(_sql_buffer)
        _sql_buffer = ""
if _sql_buffer.strip():
    _execute_sql_statement(_sql_buffer)
if columns:
    print(" | ".join(columns))
    for _row in rows:
        print(" | ".join("NULL" if value is None else str(value) for value in _row))
else:
    print("SQL statements completed:", statements_run)
`;
