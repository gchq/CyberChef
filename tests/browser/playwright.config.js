"use strict";

const {defineConfig} = require("@playwright/test");

module.exports = defineConfig({
    testDir: ".",
    testMatch: "playwright.spec.js",
    outputDir: "output",
    timeout: 10 * 60 * 1000,
    expect: {
        timeout: 5000
    },
    fullyParallel: false,
    workers: 1,
    reporter: "list",
    projects: [
        {
            name: "prod",
            use: {
                baseURL: "http://localhost:8000/index.html",
                browserName: "chromium",
                launchOptions: {
                    ...(process.env.PLAYWRIGHT_CHROME_PATH ?
                        {executablePath: process.env.PLAYWRIGHT_CHROME_PATH} :
                        {channel: "chrome"}),
                    args: ["--no-sandbox"]
                }
            }
        },
        {
            name: "dev",
            use: {
                baseURL: "http://localhost:8080",
                browserName: "chromium",
                launchOptions: {
                    ...(process.env.PLAYWRIGHT_CHROME_PATH ?
                        {executablePath: process.env.PLAYWRIGHT_CHROME_PATH} :
                        {channel: "chrome"}),
                    args: ["--no-sandbox"]
                }
            }
        }
    ]
});
