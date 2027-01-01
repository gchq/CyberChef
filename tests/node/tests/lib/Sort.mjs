import TestRegister from "../../../lib/TestRegister.mjs";
import { numericSort, hexadecimalSort } from "../../../../src/core/lib/Sort.mjs";
import it from "../../assertionHandler.mjs";
import assert from "assert";

/**
 * Asserts that a comparator places `lower` before `higher`, whichever way round they are passed.
 *
 * @param {Function} comparator
 * @param {string} lower
 * @param {string} higher
 */
function assertOrder(comparator, lower, higher) {
    assert(comparator(lower, higher) < 0, `"${lower}" should sort before "${higher}"`);
    assert(comparator(higher, lower) > 0, `"${higher}" should sort after "${lower}"`);
}

TestRegister.addApiTests([
    it("Sort: numericSort - opposite signs when arguments are swapped", () => {
        assertOrder(numericSort, "2", "10");
        assertOrder(numericSort, "x2", "x10");
        assertOrder(numericSort, "a2b10", "a10b2");
        assertOrder(numericSort, "10", "10.1");
        assertOrder(numericSort, "10", "10a");
    }),

    it("Sort: numericSort - equal values", () => {
        assert.strictEqual(numericSort("10", "10"), 0);
        assert.strictEqual(numericSort("x10", "x10"), 0);
    }),

    it("Sort: hexadecimalSort - opposite signs when arguments are swapped", () => {
        assertOrder(hexadecimalSort, "a", "10");
        assertOrder(hexadecimalSort, "x2", "x10");
        assertOrder(hexadecimalSort, "xA", "x1F");
        assertOrder(hexadecimalSort, "11", "11.1");
        assertOrder(hexadecimalSort, "11", "11g");
    }),

    it("Sort: hexadecimalSort - equal values", () => {
        assert.strictEqual(hexadecimalSort("1f", "1f"), 0);
        assert.strictEqual(hexadecimalSort("x1f", "x1f"), 0);
    }),
]);
