# Встроенные функции

[Python в Нерпе](README.md)

Эти функции доступны в Python-проектах Нерпы без импорта. Для номеров пинов и режимов используйте целые числа.

## Консоль и преобразование в строки

| Функция | Действие |
| --- | --- |
| `debug_print(text: str) -> None` | Выводит строку в консоль. |
| `number_to_string(value: float) -> str` | Преобразует число в строку для вывода или склейки с другим текстом. |
| `str(value: float) -> str` | Преобразует целое или дробное число в строку. |
| `str(value: bool, when_true: str, when_false: str) -> str` | Возвращает `when_true` при `True` и `when_false` при `False`. Все аргументы вычисляются слева направо. |

## Работа с пинами

| Функция | Действие |
| --- | --- |
| `pin_mode(pin: int, mode: int) -> None` | Настраивает режим пина. |
| `digital_write(pin: int, state: bool) -> None` | Устанавливает цифровое состояние пина. |
| `digital_read(pin: int) -> bool` | Читает цифровое состояние пина. |
| `analog_write(pin: int, value: float) -> None` | Записывает аналоговое значение от 0 до 1. |
| `analog_read(pin: int) -> float` | Читает аналоговое значение от 0 до 1. |

Для `pin_mode` доступны константы `INPUT`, `OUTPUT`, `INPUT_PULLUP` и `INPUT_PULLDOWN`.

## Время

| Функция | Действие |
| --- | --- |
| `time_delay(timeout: float) -> None` | Приостанавливает программу на указанное число миллисекунд. Передавайте конечное неотрицательное число. |
| `time_millis() -> float` | Возвращает число миллисекунд с момента запуска программы. |

В редакторе блоков этим функциям соответствуют **Поток → Подождать** и **Числа → Время с запуска (мс)**.

## Пример

```python
def setup():
    pin_mode(2, INPUT)
    pin_mode(3, OUTPUT)
    debug_print("Пины настроены")

def loop():
    digital_write(3, digital_read(2))
    debug_print(number_to_string(time_millis()))
    time_delay(1000)
```
