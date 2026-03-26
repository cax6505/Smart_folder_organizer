# Smart Folder Organiser

A safe and efficient Command Line Interface (CLI) tool designed to help you organize cluttered folders. It analyzes the files in a specified directory, categorizes them by their extensions, and allows you to either copy or move them into categorized subfolders.

## Features

- **Folder Analysis**: Scans the target directory and provides a detailed summary of the files found, including total file count and size.
- **Categorization**: Groups files into categories like `images`, `pdfs`, `videos`, `documents`, `audio`, `code`, and `others` based on their extensions.
- **Safe Organization Options**:
  - **Copy**: Safely copies files into their respective category folders, leaving the original files intact.
  - **Move**: Displaces the original files into the new category folders (includes a confirmation prompt to prevent accidental moves).
- **Flatten Directory**: A `--flatten` flag is available to move all files from subdirectories back into the root folder.
- **Visual Progress**: Displays a progress bar during the organization process.

## Installation

You can use the tool instantly with `npx` (no installation required):

```bash
npx smart-folder-organiser <folder-path>
```

Or, install it globally via npm to use the command anywhere:

```bash
npm install -g smart-folder-organiser
```

## Usage

If you installed the package globally, you can simply use the `smart-folder-organiser` command followed by your target folder path.

### 1. Analyze and Organise

To analyze a folder and choose how to organize it (copy or move):

```bash
smart-folder-organiser <folder-path>
```

**Example:**
```bash
smart-folder-organiser ./my-messy-folder
```
*(If you are using `npx`, replace `smart-folder-organiser` with `npx smart-folder-organiser`)*

### 2. Flatten a Folder

If you want to reverse an organization or simply pull all files from subfolders back into the main directory, use the `--flatten` flag.

```bash
smart-folder-organiser <folder-path> --flatten
```

**Example:**
```bash
smart-folder-organiser ./my-messy-folder --flatten
```

## Supported Categories

Files are automatically categorized based on their extensions:

- **images**: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- **pdfs**: `.pdf`
- **videos**: `.mp4`, `.mkv`, `.mov`
- **documents**: `.doc`, `.docx`, `.txt`, `.xlsx`, `.csv`
- **audio**: `.mp3`, `.wav`
- **code**: `.js`, `.ts`, `.py`, `.java`, `.cpp`, `.c`, `.html`, `.css`, `.json`, `.md`, `.jsx`, `.tsx`, `.sh`
- **others**: Any file extension not listed above.

## Technologies Used

- [inquirer](https://www.npmjs.com/package/inquirer): For interactive command-line prompts.
- [picocolors](https://www.npmjs.com/package/picocolors): For adding colors and formatting to the console output.
- [cli-progress](https://www.npmjs.com/package/cli-progress): For the visual progress bar during the copy/move operations.

## License

This project is licensed under the MIT License.