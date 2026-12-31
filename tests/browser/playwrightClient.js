"use strict";

/* eslint jsdoc/require-jsdoc: "off" */

const assert = require("node:assert/strict");
const {expect} = require("@playwright/test");

const KEY_NAMES = {
    CONTROL: "Control",
    INSERT: "Insert",
    SHIFT: "Shift",
    RETURN: "\n"
};

function isRegex(value) {
    return value instanceof RegExp;
}

function normalizeText(value) {
    return value.replace(/[^\S\n]+/g, " ").replace(/ *\n */g, "\n").trim();
}

class PlaywrightActions {
    constructor(client) {
        this.client = client;
        this.actions = [];
    }

    move(options) {
        this.actions.push(["move", options]);
        return this;
    }

    press() {
        this.actions.push(["press"]);
        return this;
    }

    release() {
        this.actions.push(["release"]);
        return this;
    }

    keyDown(key) {
        this.actions.push(["keyDown", key]);
        return this;
    }

    keyUp(key) {
        this.actions.push(["keyUp", key]);
        return this;
    }

    async perform() {
        for (const [action, value] of this.actions) {
            if (action === "move") {
                await this.client.page.mouse.move(value.x, value.y, {steps: value.duration ? 2 : 1});
            } else if (action === "press") {
                await this.client.page.mouse.down();
            } else if (action === "release") {
                await this.client.page.mouse.up();
            } else if (action === "keyDown") {
                await this.client.page.keyboard.down(value);
            } else if (action === "keyUp") {
                await this.client.page.keyboard.up(value);
            }
        }
    }
}

class PlaywrightClient {
    constructor(page, baseURL) {
        this.page = page;
        this.baseURL = baseURL;
        this.launchUrl = baseURL;
        this.queue = [];
        this.afterCurrent = [];
        this.error = null;
        this.running = false;
        this.locatorMode = "css";
        this.Keys = KEY_NAMES;
        this.cdpSession = null;

        this.driver = {
            actions: () => new PlaywrightActions(this),
            sendAndGetDevToolsCommand: async (method, params) => {
                if (!this.cdpSession) {
                    this.cdpSession = await this.page.context().newCDPSession(this.page);
                }
                return this.cdpSession.send(method, params);
            }
        };

        this.assert = {
            urlContains: text => this._enqueue(() =>
                expect.poll(() => this.page.url()).toContain(text))
        };

        this.expect = this._expect.bind(this);
        this.expect.element = selector => this._elementAssertion(selector);
        this.expect.elements = selector => this._elementAssertion(selector);
    }

    _enqueue(action) {
        (this.running ? this.afterCurrent : this.queue).push(action);
        return this;
    }

    async flush() {
        while (this.queue.length) {
            const action = this.queue.shift();
            this.afterCurrent = [];
            this.running = true;
            try {
                await action();
            } catch (error) {
                this.error ||= error;
            } finally {
                this.running = false;
            }
            if (this.afterCurrent.length) {
                this.queue.unshift(...this.afterCurrent);
            }
            if (this.error) {
                this.queue.length = 0;
                break;
            }
        }
        if (this.error) {
            const error = this.error;
            this.error = null;
            throw error;
        }
    }

    _locator(selector, type) {
        const locatorType = type || this.locatorMode;
        if (locatorType === "link text") {
            return this.page.getByRole("link", {name: selector, exact: true});
        }
        if (locatorType === "xpath" || (locatorType === "css" && selector.startsWith("//"))) {
            return this.page.locator(`xpath=${selector}`);
        }
        return this.page.locator(selector);
    }

    _evaluate(fn, args=[]) {
        const source = `(${fn.toString()})(...${JSON.stringify(args)})`;
        return this.page.evaluate(source);
    }

    _execute(fn, args, callback) {
        if (this.running) {
            const result = this._evaluate(fn, args);
            return callback ? result.then(value => callback({value})) : result;
        }
        if (callback) {
            return this._enqueue(async () => {
                const value = await this._evaluate(fn, args);
                callback({value});
            });
        }
        if (this.running) return this._evaluate(fn, args);
        let resolveResult;
        let rejectResult;
        const result = new Promise((resolve, reject) => {
            resolveResult = resolve;
            rejectResult = reject;
        });
        result.catch(() => {});
        this._enqueue(async () => {
            try {
                resolveResult(await this._evaluate(fn, args));
            } catch (error) {
                rejectResult(error);
                throw error;
            }
        });
        return result;
    }

    _expect(value) {
        return this._valueAssertion(value);
    }

    _valueAssertion(value, negate=false) {
        const client = this;
        const terminal = (method, args) => client._enqueue(() => {
            const expected = args[0];
            let passed;
            if (method === "equal" || method === "equals") {
                passed = Object.is(value, expected);
            } else if (method === "contain" || method === "contains") {
                passed = typeof value === "string" ?
                    value.includes(expected) :
                    Array.isArray(value) && value.includes(expected);
            } else if (method === "match" || method === "matches") {
                passed = isRegex(expected) && expected.test(value);
            } else if (method === "greaterThan") {
                passed = value > expected;
            } else if (method === "lessThan") {
                passed = value < expected;
            } else if (method === "within") {
                passed = value >= expected && value <= args[1];
            } else {
                throw new Error(`Unsupported assertion: ${method}`);
            }
            assert.equal(negate ? !passed : passed, true,
                `Expected ${JSON.stringify(value)} ${negate ? "not " : ""}${method} ${JSON.stringify(args)}`);
        });

        const make = (negated=negate) => new Proxy({}, {
            get: (_target, property) => {
                if (["to", "be", "that", "which", "have"].includes(property)) return make(negated);
                if (property === "not") return client._valueAssertion(value, !negated);
                if (["equal", "equals", "contain", "contains", "match", "matches",
                     "greaterThan", "lessThan", "within"].includes(property)) {
                    return (...args) => terminal(property, args);
                }
                return make(negated);
            }
        });
        return make();
    }

    _elementAssertion(selector) {
        const client = this;
        const state = {kind: "element", attribute: null, css: null, negate: false};
        const make = () => new Proxy({}, {
            get: (_target, property) => {
                if (["to", "be", "that", "which", "have"].includes(property)) return make();
                if (property === "not") {
                    state.negate = !state.negate;
                    return make();
                }
                if (property === "does") return make();
                if (property === "before") {
                    return timeout => {
                        state.timeout = timeout;
                        return client;
                    };
                }
                if (property === "text") {
                    state.kind = "text";
                    return make();
                }
                if (property === "value") {
                    state.kind = "property";
                    state.property = "value";
                    return make();
                }
                if (property === "count") {
                    state.kind = "count";
                    return make();
                }
                if (property === "attribute" || property === "property" || property === "css") {
                    return name => {
                        state.kind = property;
                        state[property] = name;
                        return make();
                    };
                }
                if (["visible", "present", "selected"].includes(property)) {
                    client._enqueue(async () => {
                        const locator = client._locator(selector);
                        if (property === "visible") {
                            if (state.negate) await expect(locator.first()).toBeHidden({timeout: state.timeout || 5000});
                            else await expect(locator.first()).toBeVisible({timeout: state.timeout || 5000});
                        } else if (property === "selected") {
                            await expect.poll(
                                () => locator.first().evaluate(element => element.selected || element.checked),
                                {timeout: state.timeout || 5000}
                            ).toBe(!state.negate);
                        } else if (state.negate) {
                            await expect(locator).toHaveCount(0, {timeout: state.timeout || 5000});
                        } else {
                            await expect(locator.first()).toBeAttached({timeout: state.timeout || 5000});
                        }
                        state.negate = false;
                    });
                    return make();
                }
                if (["equal", "equals", "contain", "contains", "match", "matches"].includes(property)) {
                    return (...args) => {
                        client._enqueue(async () => {
                            const locator = client._locator(selector);
                            let actual;
                            if (state.kind === "count") {
                                actual = await locator.count();
                            } else if (state.kind === "text") {
                                const text = locator.first();
                                const expected = args[0];
                                const actualText = async () => normalizeText(await text.evaluate(element =>
                                    element instanceof HTMLElement ? element.innerText : element.textContent));
                                if (property === "equal" || property === "equals") {
                                    if (state.negate) await expect.poll(actualText, {timeout: state.timeout || 5000}).not.toBe(expected);
                                    else await expect.poll(actualText, {timeout: state.timeout || 5000}).toBe(expected);
                                } else if (property === "contain" || property === "contains") {
                                    if (state.negate) await expect.poll(actualText, {timeout: state.timeout || 5000}).not.toContain(expected);
                                    else await expect.poll(actualText, {timeout: state.timeout || 5000}).toContain(expected);
                                } else if (state.negate) {
                                    await expect.poll(actualText, {timeout: state.timeout || 5000}).not.toMatch(expected);
                                } else {
                                    await expect.poll(actualText, {timeout: state.timeout || 5000}).toMatch(expected);
                                }
                                state.negate = false;
                                return;
                            } else if (state.kind === "attribute") {
                                actual = await locator.first().getAttribute(state.attribute);
                            } else if (state.kind === "property") {
                                const actualProperty = () =>
                                    locator.first().evaluate((element, name) => element[name], state.property);
                                const expected = args[0];
                                if (property === "equal" || property === "equals") {
                                    if (state.negate) await expect.poll(actualProperty, {timeout: state.timeout || 5000}).not.toBe(expected);
                                    else await expect.poll(actualProperty, {timeout: state.timeout || 5000}).toBe(expected);
                                } else if (property === "contain" || property === "contains") {
                                    if (state.negate) await expect.poll(actualProperty, {timeout: state.timeout || 5000}).not.toContain(expected);
                                    else await expect.poll(actualProperty, {timeout: state.timeout || 5000}).toContain(expected);
                                } else if (state.negate) {
                                    await expect.poll(actualProperty, {timeout: state.timeout || 5000}).not.toMatch(expected);
                                } else {
                                    await expect.poll(actualProperty, {timeout: state.timeout || 5000}).toMatch(expected);
                                }
                                state.negate = false;
                                return;
                            } else if (state.kind === "css") {
                                actual = await locator.first().evaluate((element, name) =>
                                    getComputedStyle(element).getPropertyValue(name), state.css);
                            } else {
                                throw new Error(`Missing assertion target for ${selector}`);
                            }

                            const expected = args[0];
                            let passed;
                            if (property === "equal" || property === "equals") {
                                passed = Object.is(actual, expected);
                            } else if (property === "contain" || property === "contains") {
                                passed = (actual ?? "").includes(expected);
                            } else {
                                passed = expected.test(actual ?? "");
                            }
                            assert.equal(state.negate ? !passed : passed, true,
                                `Expected ${JSON.stringify(actual)} ${state.negate ? "not " : ""}${property} ${String(expected)}`);
                            state.negate = false;
                        });
                        return {
                            before: timeout => {
                                state.timeout = timeout;
                                return client;
                            }
                        };
                    };
                }
                return make();
            }
        });
        return make();
    }

    _actions(callback) {
        return this._enqueue(async () => {
            const actions = new PlaywrightActions(this);
            const driver = {
                actions: () => actions,
                execute: (fn, args=[]) => this._evaluate(fn, args)
            };
            const result = await callback.call(driver);
            if (result instanceof PlaywrightActions) {
                await result.perform();
            }
        });
    }

    resizeWindow(width, height) {
        return this._enqueue(() => this.page.setViewportSize({width, height}));
    }

    url(url) {
        return this._enqueue(() => this.page.goto(url || this.baseURL));
    }

    urlHash(hash) {
        return this._enqueue(() => this.page.evaluate(value => {
            location.hash = value;
        }, hash));
    }

    useCss() {
        return this._enqueue(() => {
            this.locatorMode = "css";
        });
    }

    useXpath() {
        return this._enqueue(() => {
            this.locatorMode = "xpath";
        });
    }

    click(selector, value) {
        const type = value ? selector : undefined;
        const target = value || selector;
        return this._enqueue(() => this._locator(target, type).first().click());
    }

    doubleClick(selector, value) {
        const type = value ? selector : undefined;
        const target = value || selector;
        return this._enqueue(() => this._locator(target, type).first().dblclick());
    }

    moveToElement(selector, x, y) {
        return this._enqueue(() => this._locator(selector).first().hover({position: {x, y}}));
    }

    getLocationInView(selector) {
        return this._enqueue(() => this._locator(selector).first().scrollIntoViewIfNeeded());
    }

    before(timeout) {
        this.assertionTimeout = timeout;
        return this;
    }

    clearValue(selector) {
        return this._enqueue(async () => {
            const locator = this._locator(selector).first();
            await locator.fill("");
            await locator.dispatchEvent("keyup", {
                key: "Backspace",
                code: "Backspace",
                keyCode: 8,
                which: 8
            });
        });
    }

    setValue(selector, value) {
        return this._enqueue(async () => {
            const locator = this._locator(selector).first();
            if (await locator.evaluate(element => element instanceof HTMLInputElement && element.type === "file")) {
                await locator.setInputFiles(value);
            } else {
                await locator.fill("");
                await locator.pressSequentially(value);
            }
        });
    }

    sendKeys(selector, value) {
        return this._enqueue(async () => {
            const locator = this._locator(selector).first();
            await locator.click();
            if (value === KEY_NAMES.RETURN) {
                await this.page.keyboard.press("Enter");
            } else {
                await locator.pressSequentially(value);
            }
        });
    }

    getText(selector, callback) {
        return this._enqueue(async () => {
            const value = normalizeText(await this._locator(selector).first().innerText());
            callback({value});
        });
    }

    waitForElementVisible(selector, timeout=5000) {
        return this._enqueue(() => this._locator(selector).first().waitFor({state: "visible", timeout}));
    }

    waitForElementNotVisible(selector, timeout=5000) {
        return this._enqueue(() => this._locator(selector).first().waitFor({state: "hidden", timeout}));
    }

    waitForElementPresent(selector, timeout=5000) {
        return this._enqueue(() => this._locator(selector).first().waitFor({state: "attached", timeout}));
    }

    waitForElementNotPresent(selector, timeout=5000) {
        return this._enqueue(() => this._locator(selector).first().waitFor({state: "detached", timeout}));
    }

    pause(milliseconds) {
        return this._enqueue(() => this.page.waitForTimeout(milliseconds));
    }

    execute(fn, args, callback) {
        if (!Array.isArray(args)) {
            callback = args;
            args = [];
        }
        return this._execute(fn, args, callback);
    }

    perform(callback) {
        return this._actions(callback);
    }

    expectPageValue(fn, expected, timeout=5000) {
        return this._enqueue(async () => {
            const actual = () => this._evaluate(fn);
            if (isRegex(expected)) {
                await expect.poll(actual, {timeout}).toMatch(expected);
            } else {
                await expect.poll(actual, {timeout}).toBe(expected);
            }
        });
    }

    waitUntil(callback, timeout=5000) {
        return this._enqueue(async () => {
            const end = Date.now() + timeout;
            const driver = {execute: (fn, args=[]) => this._evaluate(fn, args)};
            while (Date.now() < end) {
                if (await callback.call(driver)) return;
                await this.page.waitForTimeout(100);
            }
            throw new Error(`Condition was not met within ${timeout}ms`);
        });
    }

    end() {
        return this;
    }
}

module.exports = PlaywrightClient;
