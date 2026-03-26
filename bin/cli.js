#!/usr/bin/env node

const path = require("path");
const fsSync = require("fs");
const { version } = require("../package.json");

// Lazy-loaded after flag checks so --version/--help work without deps
let inquirer, pc, cliProgress;
function loadDeps() {
  const { analyzeFolder, executeOrganize, flattenFolder, undoOrganize } = require("../src/organiser");
  inquirer = require("inquirer");
  pc = require("picocolors");
  cliProgress = require("cli-progress");
  return { analyzeFolder, executeOrganize, flattenFolder, undoOrganize };
}

function formatSize(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function printHelp() {
  console.log("Usage:");
  console.log("  smart-folder-organiser <folder-path>");
  console.log("  smart-folder-organiser <folder-path> --flatten");
  console.log("  smart-folder-organiser <folder-path> --undo");
  console.log("  smart-folder-organiser <folder-path> --dry-run");
  console.log("  smart-folder-organiser --version");
  console.log("  smart-folder-organiser --help");
}

async function run() {
  const args = process.argv.slice(2);
  const flags = args.filter(a => a.startsWith("--"));
  const positional = args.filter(a => !a.startsWith("--"));

  if (flags.includes("--version")) {
    console.log(`smart-folder-organiser v${version}`);
    return;
  }

  if (flags.includes("--help") || positional.length === 0) {
    printHelp();
    process.exitCode = positional.length === 0 ? 1 : 0;
    return;
  }

  const folderPath = positional[0];
  const absolutePath = path.resolve(folderPath);
  const isDryRun = flags.includes("--dry-run");
  const isFlatten = flags.includes("--flatten");
  const isUndo = flags.includes("--undo");

  const { analyzeFolder, executeOrganize, flattenFolder, undoOrganize } = loadDeps();

  if (!fsSync.existsSync(absolutePath)) {
    console.error(pc.red(`\nError: The path "${folderPath}" does not exist.\n`));
    process.exitCode = 1;
    return;
  }

  const pathStats = fsSync.statSync(absolutePath);
  if (!pathStats.isDirectory()) {
    console.error(pc.red(`\nError: "${folderPath}" is not a directory.\n`));
    process.exitCode = 1;
    return;
  }

  if (isUndo) {
    if (isDryRun) {
      console.log(pc.yellow("\n[DRY RUN] Would undo organization in: " + absolutePath + "\n"));
      return;
    }
    console.log(pc.blue(`\nUndoing organization in: ${absolutePath}...\n`));
    try {
      await undoOrganize(absolutePath);
      console.log(pc.green("✔ Organization successfully undone! Files restored.\n"));
    } catch (err) {
      console.error(pc.red(`\nError: ${err.message}\n`));
      process.exitCode = 1;
    }
    return;
  }

  if (isFlatten) {
    if (isDryRun) {
      console.log(pc.yellow("\n[DRY RUN] Would flatten folder: " + absolutePath + "\n"));
      return;
    }
    console.log(pc.blue(`\nFlattening folder: ${absolutePath}...\n`));
    try {
      await flattenFolder(absolutePath);
      console.log(pc.green("✔ Folder successfully flattened!\n"));
    } catch (err) {
      console.error(pc.red(`\nError flattening folder: ${err.message}\n`));
      process.exitCode = 1;
    }
    return;
  }

  console.log(pc.blue(`\nAnalyzing folder: ${absolutePath}...\n`));

  try {
    const stats = await analyzeFolder(absolutePath);

    if (stats.totalFiles === 0) {
      console.log(pc.yellow("No files found to organise."));
      return;
    }

    console.log(pc.bold(pc.underline("Analysis Summary")));
    console.log(`Total Files: ${pc.green(stats.totalFiles)}`);
    console.log(`Total Size: ${pc.green(formatSize(stats.totalSize))}\n`);

    console.log(pc.bold("Category Breakdown:"));
    Object.entries(stats.categories).forEach(([category, data]) => {
      console.log(
        `  ${pc.cyan(category.padEnd(15))}: ${String(data.count).padStart(4)} file(s) - ${pc.yellow(formatSize(data.size))}`
      );
    });
    console.log("");

    if (isDryRun) {
      console.log(pc.yellow("[DRY RUN] No files were moved or copied.\n"));
      console.log(pc.bold("Files that would be organized:"));
      stats.filesToOrganise.forEach(f => {
        console.log(`  ${pc.dim(f.source)} → ${pc.cyan(f.destination)}`);
      });
      console.log("");
      return;
    }

    const actionAnswer = await inquirer.prompt([
      {
        type: "list",
        name: "action",
        message: "How would you like to organise these files?",
        choices: [
          { name: "Copy (Safe, duplicates files)", value: "copy" },
          { name: "Move (Efficient, removes original files)", value: "move" },
          { name: "Cancel", value: "cancel" }
        ],
        default: "copy"
      }
    ]);

    if (actionAnswer.action === "cancel") {
      console.log(pc.red("\nOrganization cancelled.\n"));
      return;
    }

    if (actionAnswer.action === "move") {
      const confirmMove = await inquirer.prompt([
        {
          type: "confirm",
          name: "sure",
          message: pc.yellow("Are you sure you want to MOVE files? Original files will be displaced."),
          default: false
        }
      ]);

      if (!confirmMove.sure) {
        console.log(pc.red("\nOrganization cancelled.\n"));
        return;
      }
    }

    const confirmProceed = await inquirer.prompt([
      {
        type: "confirm",
        name: "proceed",
        message: `Proceed with ${actionAnswer.action === "copy" ? "copying" : "moving"} ${stats.totalFiles} file(s)?`,
        default: true
      }
    ]);

    if (!confirmProceed.proceed) {
      console.log(pc.red("\nOrganization cancelled.\n"));
      return;
    }

    console.log(pc.blue("\nOrganizing files..."));

    const bar = new cliProgress.SingleBar({}, cliProgress.Presets.shades_classic);
    bar.start(stats.totalFiles, 0);

    await executeOrganize(stats.filesToOrganise, actionAnswer.action, () => bar.increment(), absolutePath);

    bar.stop();
    console.log(pc.green("\n✔ Organization complete!\n"));
  } catch (err) {
    if (err.code === "ENOENT") {
      console.error(pc.red(`\nError: The path "${folderPath}" does not exist.\n`));
    } else {
      console.error(pc.red(`\nAn error occurred: ${err.message}\n`));
    }
    process.exitCode = 1;
  }
}

run().catch(err => {
  console.error(`\nFatal error: ${err.message}\n`);
  process.exitCode = 1;
});
