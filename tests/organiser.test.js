const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs").promises;
const path = require("path");
const getCategory = require("../src/fileClassifier");
const { analyzeFolder, executeOrganize, flattenFolder, undoOrganize, ORGANISED_DIR } = require("../src/organiser");

const TEST_DIR = path.join(__dirname, "__test_sandbox__");

async function cleanTestDir() {
    try {
        await fs.rm(TEST_DIR, { recursive: true, force: true });
    } catch { }
}

async function setupTestDir(files = []) {
    await cleanTestDir();
    await fs.mkdir(TEST_DIR, { recursive: true });
    for (const file of files) {
        const filePath = path.join(TEST_DIR, file);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, `content of ${file}`);
    }
}

async function exists(p) {
    try { await fs.access(p); return true; } catch { return false; }
}

describe("fileClassifier", () => {
    it("classifies images", () => {
        assert.equal(getCategory("photo.jpg"), "images");
        assert.equal(getCategory("icon.svg"), "images");
        assert.equal(getCategory("pic.PNG"), "images");
    });

    it("classifies videos", () => {
        assert.equal(getCategory("movie.mp4"), "videos");
        assert.equal(getCategory("clip.webm"), "videos");
    });

    it("classifies audio", () => {
        assert.equal(getCategory("song.mp3"), "audio");
        assert.equal(getCategory("track.flac"), "audio");
    });

    it("classifies documents and pdfs", () => {
        assert.equal(getCategory("report.pdf"), "pdfs");
        assert.equal(getCategory("data.csv"), "documents");
        assert.equal(getCategory("slides.pptx"), "documents");
    });

    it("classifies archives", () => {
        assert.equal(getCategory("backup.zip"), "archives");
        assert.equal(getCategory("release.tar"), "archives");
    });

    it("classifies code", () => {
        assert.equal(getCategory("app.js"), "code");
        assert.equal(getCategory("main.go"), "code");
        assert.equal(getCategory("config.yaml"), "code");
    });

    it("returns others for unknown", () => {
        assert.equal(getCategory("file.xyz"), "others");
    });

    it("is case-insensitive", () => {
        assert.equal(getCategory("IMAGE.JPG"), "images");
        assert.equal(getCategory("VIDEO.MP4"), "videos");
    });
});

describe("analyzeFolder", () => {
    after(cleanTestDir);

    it("categorizes files correctly", async () => {
        await setupTestDir(["photo.jpg", "app.js", "readme.md", "data.xyz"]);
        const stats = await analyzeFolder(TEST_DIR);
        assert.equal(stats.totalFiles, 4);
        assert.equal(stats.categories["images"].count, 1);
        assert.equal(stats.categories["code"].count, 2);
        assert.ok(stats.categories["others/xyz"]);
    });

    it("ignores node_modules and .git", async () => {
        await setupTestDir(["app.js", "node_modules/dep.js", ".git/config"]);
        const stats = await analyzeFolder(TEST_DIR);
        assert.equal(stats.totalFiles, 1);
    });

    it("skips organised directory", async () => {
        await setupTestDir(["app.js", "organised/code/old.js"]);
        const stats = await analyzeFolder(TEST_DIR);
        assert.equal(stats.totalFiles, 1);
    });

    it("handles empty directory", async () => {
        await setupTestDir([]);
        const stats = await analyzeFolder(TEST_DIR);
        assert.equal(stats.totalFiles, 0);
    });
});

describe("executeOrganize", () => {
    after(cleanTestDir);

    it("copies files and preserves originals", async () => {
        await setupTestDir(["photo.jpg", "app.js"]);
        const stats = await analyzeFolder(TEST_DIR);
        await executeOrganize(stats.filesToOrganise, "copy", null, TEST_DIR);

        assert.ok(await exists(path.join(TEST_DIR, ORGANISED_DIR, "images", "photo.jpg")));
        assert.ok(await exists(path.join(TEST_DIR, ORGANISED_DIR, "code", "app.js")));
        assert.ok(await exists(path.join(TEST_DIR, "photo.jpg")));
        assert.ok(await exists(path.join(TEST_DIR, "app.js")));
    });

    it("moves files and removes originals", async () => {
        await setupTestDir(["photo.jpg", "app.js"]);
        const stats = await analyzeFolder(TEST_DIR);
        await executeOrganize(stats.filesToOrganise, "move", null, TEST_DIR);

        assert.ok(await exists(path.join(TEST_DIR, ORGANISED_DIR, "images", "photo.jpg")));
        assert.ok(!(await exists(path.join(TEST_DIR, "photo.jpg"))));
        assert.ok(!(await exists(path.join(TEST_DIR, "app.js"))));
    });

    it("saves manifest file", async () => {
        await setupTestDir(["photo.jpg"]);
        const stats = await analyzeFolder(TEST_DIR);
        await executeOrganize(stats.filesToOrganise, "copy", null, TEST_DIR);

        const manifestPath = path.join(TEST_DIR, ORGANISED_DIR, ".organise-manifest.json");
        assert.ok(await exists(manifestPath));
        const manifest = JSON.parse(await fs.readFile(manifestPath, "utf-8"));
        assert.equal(manifest.length, 1);
        assert.ok(manifest[0].originalPath.endsWith("photo.jpg"));
    });

    it("calls progress callback", async () => {
        await setupTestDir(["a.jpg", "b.js", "c.pdf"]);
        const stats = await analyzeFolder(TEST_DIR);
        let count = 0;
        await executeOrganize(stats.filesToOrganise, "copy", () => count++, TEST_DIR);
        assert.equal(count, 3);
    });
});

describe("flattenFolder", () => {
    after(cleanTestDir);

    it("flattens nested files to root", async () => {
        await setupTestDir(["sub1/a.jpg", "sub2/b.js", "root.txt"]);
        await flattenFolder(TEST_DIR);
        const items = await fs.readdir(TEST_DIR);
        assert.ok(items.includes("a.jpg"));
        assert.ok(items.includes("b.js"));
        assert.ok(items.includes("root.txt"));
    });

    it("removes empty subdirectories", async () => {
        await setupTestDir(["sub1/a.jpg"]);
        await flattenFolder(TEST_DIR);
        const items = await fs.readdir(TEST_DIR);
        assert.ok(!items.includes("sub1"));
        assert.ok(items.includes("a.jpg"));
    });
});

describe("undoOrganize", () => {
    after(cleanTestDir);

    it("restores root files to original positions", async () => {
        await setupTestDir(["photo.jpg", "app.js", "report.pdf"]);
        const stats = await analyzeFolder(TEST_DIR);
        await executeOrganize(stats.filesToOrganise, "move", null, TEST_DIR);
        assert.ok(!(await exists(path.join(TEST_DIR, "photo.jpg"))));
        await undoOrganize(TEST_DIR);
        assert.ok(await exists(path.join(TEST_DIR, "photo.jpg")));
        assert.ok(await exists(path.join(TEST_DIR, "app.js")));
        assert.ok(await exists(path.join(TEST_DIR, "report.pdf")));
        assert.ok(!(await exists(path.join(TEST_DIR, ORGANISED_DIR))));
    });

    it("restores nested files to exact original subdirectory", async () => {
        await setupTestDir(["projects/src/app.js", "projects/docs/readme.md", "photo.jpg"]);
        const stats = await analyzeFolder(TEST_DIR);
        await executeOrganize(stats.filesToOrganise, "move", null, TEST_DIR);

        // All originals should be gone
        assert.ok(!(await exists(path.join(TEST_DIR, "projects", "src", "app.js"))));
        assert.ok(!(await exists(path.join(TEST_DIR, "photo.jpg"))));

        await undoOrganize(TEST_DIR);

        // Files should be back in exact original nested paths
        assert.ok(await exists(path.join(TEST_DIR, "projects", "src", "app.js")));
        assert.ok(await exists(path.join(TEST_DIR, "projects", "docs", "readme.md")));
        assert.ok(await exists(path.join(TEST_DIR, "photo.jpg")));
        assert.ok(!(await exists(path.join(TEST_DIR, ORGANISED_DIR))));
    });

    it("restores files after copy (with duplicates at root)", async () => {
        await setupTestDir(["sub/photo.jpg"]);
        const stats = await analyzeFolder(TEST_DIR);
        await executeOrganize(stats.filesToOrganise, "copy", null, TEST_DIR);

        await undoOrganize(TEST_DIR);

        assert.ok(await exists(path.join(TEST_DIR, "sub", "photo.jpg")));
        assert.ok(!(await exists(path.join(TEST_DIR, ORGANISED_DIR))));
    });

    it("throws error when no organised folder exists", async () => {
        await setupTestDir(["file.txt"]);
        await assert.rejects(() => undoOrganize(TEST_DIR), { message: /Nothing to undo/ });
    });
});
