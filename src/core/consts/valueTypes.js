export const vmTypes = { int: 0x00, float: 0x01, boolean: 0x02, string: 0x03, void: 0x04, array: 0x05 };

export const valueTypes = { int: vmTypes.int, float: vmTypes.float, none: vmTypes.void, boolean: vmTypes.boolean, string: vmTypes.string };

export const variableTypes = { int: "Целое", float: "Дробное", none: "None", boolean: "Логическое", string: "Строка" };
