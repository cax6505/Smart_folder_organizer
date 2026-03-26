# Smart Folder Organiser - Testing Guide

This guide will walk you through step-by-step instructions on how to test all the new powerful features added to the Smart Folder Organiser.

## Prerequisites
Open your terminal and make sure you are in the root directory of the project:
```bash
cd /path/to/smart_folder_organiser
```

Make sure the CLI is linked globally (or use `node bin/cli.js`):
```bash
npm link
```
*(Now you can use the command `smart-folder-organiser` anywhere)*

---

## Step 1: Create a Dummy Project (The Sandbox)
Let's create a messy dummy folder with different file types and a simulated developer environment. Run this command in your terminal:

```bash
mkdir -p demo_folder
touch demo_folder/app.js demo_folder/style.css demo_folder/index.html
touch demo_folder/vacation.png demo_folder/movie.mp4 demo_folder/document.pdf
touch demo_folder/unknown_file.xyz demo_folder/another_unknown_file.abc
mkdir -p demo_folder/node_modules demo_folder/.git
touch demo_folder/node_modules/ignore_me.js demo_folder/.git/config
```

You now have a folder named `demo_folder` containing:
- Code files (`app.js`, `style.css`, `index.html`)
- Media files (`vacation.png`, `movie.mp4`)
- Document file (`document.pdf`)
- Unknown files (`unknown_file.xyz`, `another_unknown_file.abc`)
- Development folders (`node_modules`, `.git`) containing dummy files.

---

## Step 2: Test Analysis & Smart Filtering
Run the organiser pointing to our sandbox:

```bash
smart-folder-organiser demo_folder
```

**Expected Result:**
- The CLI should show an "Analysis Summary".
- **Crucial**: It should report exactly **8 files** found. It should completely ignore the files inside `node_modules` and `.git` because of the new smart filtering.
- You should see `others/xyz` and `others/abc` in the category breakdown instead of just a generic `others` folder.
- The prompt will ask: `How would you like to organise these files?`

Use your arrow keys to select **Cancel** for now.

---

## Step 3: Test Organizing with "Copy" Mode
Run the tool again:

```bash
smart-folder-organiser demo_folder
```

This time, at the prompt:
1. Select **Copy (Safe, duplicates files)**.
2. The prompt will ask: `Do you want to proceed with organizing these files?`
3. Hit `Enter` (for Yes).

**Expected Result:**
- You should see a fancy progress bar as the files are organized.
- Now, check the contents of `demo_folder`.
  ```bash
  ls demo_folder
  ```
- You will see a new `organised` folder.
- Check inside `organised`:
  ```bash
  ls demo_folder/organised
  ```
- You should see nicely structured folders: `code`, `images`, `pdfs`, `videos`, and inside `others` there should be `xyz` and `abc` subfolders!
- **Important**: Because you chose "Copy", the original loose files (like `app.js`) are still sitting safely alongside the `organised` folder.

---

## Step 4: Test The "Flatten" Command
Let's say you messed up and want to revert the organization. We will use the `--flatten` flag to unpack everything.

Run this command:
```bash
smart-folder-organiser demo_folder/organised --flatten
```

**Expected Result:**
- The tool will extract everything out of their categorized folders (`code`, `images`, etc.) and dump them directly into the root of `demo_folder/organised`.
- It will automatically delete the empty category folders.
- Note: It will still ignore `.git` and `node_modules` during flattening!

You can verify success by running:
```bash
ls demo_folder/organised
```
All your original root files should be sitting right there without any subfolders.

---

## Step 5: Test Organizing with "Move" Mode (Efficient)
Let's delete the `organised` folder and start fresh to test moving.

1. Clean up the sandbox:
   ```bash
   rm -rf demo_folder/organised
   ```
2. Run the organiser again:
   ```bash
   smart-folder-organiser demo_folder
   ```
3. At the prompt, select **Move (Efficient, removes original files)**.
4. You will get a warning: `Are you sure you want to MOVE files? Original files will be displaced.` Type **y** and hit Enter.
5. And confirm one last time to proceed.

**Expected Result:**
- Look inside your `demo_folder` now:
  ```bash
  ls demo_folder
  ```
- The original loose files (`app.js`, `vacation.png`, etc.) are GONE!
- They have been completely moved into the `organised/` folder structure, freeing up disk space by not duplicating them.
- Check `demo_folder/organised` to verify they are safely tucked inside their correct category folders.

---
## Cleanup
When you are done testing, you can delete the dummy project:
```bash
rm -rf demo_folder
```
