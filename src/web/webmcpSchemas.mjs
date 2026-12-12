/** @typedef {{type?: string, enum?: (string | number)[], properties?: Record<string, Schema>, required?: string[], additionalProperties?: boolean, items?: Schema, oneOf?: Schema[], maxItems?: number, minLength?: number, maxLength?: number, minimum?: number, maximum?: number, pattern?: string}} Schema */

/** @param {Record<string, Schema>} properties @param {string[]} [required] @returns {Schema} */
export function objectSchema(properties, required=Object.keys(properties)) {
    return {type: "object", properties, required, additionalProperties: false};
}

export const revisionSchema = {type: "integer", minimum: 0};
export const resultIdSchema = {type: "string", minLength: 1, maxLength: 64};
export const recipeSchema = {
    type: "array",
    maxItems: 32,
    items: objectSchema({
        op: {type: "string", minLength: 1, maxLength: 100},
        args: {type: "array", items: {oneOf: [
            {type: "string"}, {type: "number"}, {type: "boolean"},
            objectSchema({option: {type: "string"}, string: {type: "string"}})
        ]}},
        disabled: {type: "boolean"},
        breakpoint: {type: "boolean"}
    }, ["op", "args"])
};
export const cribSchema = {
    oneOf: [
        objectSchema({
            type: {enum: ["utf8"]},
            value: {type: "string", minLength: 1, maxLength: 256},
            offset: revisionSchema,
            stage: {oneOf: [{enum: ["final", "any"]}, {type: "integer", minimum: 0, maximum: 31}]}
        }, ["type", "value"]),
        objectSchema({
            type: {enum: ["hex"]},
            value: {type: "string", pattern: "^(?:[0-9a-fA-F]{2}){1,128}$"},
            offset: revisionSchema,
            stage: {oneOf: [{enum: ["final", "any"]}, {type: "integer", minimum: 0, maximum: 31}]}
        }, ["type", "value"])
    ]
};

/** @param {Schema} schema @param {unknown} value @returns {boolean} */
export function matchesSchema(schema, value) {
    if (schema.oneOf) return schema.oneOf.filter(option => matchesSchema(option, value)).length === 1;
    if (schema.enum) return schema.enum.some(option => option === value);
    switch (schema.type) {
        case "object":
            return Boolean(value && typeof value === "object" && !Array.isArray(value) &&
                schema.required?.every(key => Object.hasOwn(value, key)) &&
                Object.entries(value).every(([key, item]) => schema.properties &&
                    Object.hasOwn(schema.properties, key) && matchesSchema(schema.properties[key], item)));
        case "array": {
            const items = schema.items;
            return Array.isArray(value) && value.length <= (schema.maxItems ?? Infinity) &&
                Boolean(items && value.every(item => matchesSchema(items, item)));
        }
        case "string":
            return typeof value === "string" && value.length >= (schema.minLength ?? 0) &&
                value.length <= (schema.maxLength ?? Infinity) && (!schema.pattern || new RegExp(schema.pattern).test(value));
        case "integer":
        case "number":
            return typeof value === "number" && Number.isFinite(value) &&
                (schema.type !== "integer" || Number.isSafeInteger(value)) &&
                value >= (schema.minimum ?? -Infinity) && value <= (schema.maximum ?? Infinity);
        case "boolean":
            return typeof value === "boolean";
        default:
            return false;
    }
}
