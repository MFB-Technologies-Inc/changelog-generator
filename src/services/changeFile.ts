// Copyright 2024 MFB Technologies, Inc.

import path from "path"
import { ChangeFile, isChangeFile } from "../types/changeFile.js"
import {
  deleteFiles,
  getFilesListInDirectory,
  readJson,
  writeJson
} from "./fileSystem.js"
import { changeFileDirectoryRoot } from "../constants.js"

/** Gets all of the file paths for each local change file in a specific branch. */
export async function getBranchesChangeFiles(args: {
  targetBranchName: string
  projectRootDir: string
}): Promise<string[]> {
  const changeFileFullRootDir = path.join(
    args.projectRootDir,
    changeFileDirectoryRoot
  )
  const allFileNames = await getFilesListInDirectory({
    path: changeFileFullRootDir
  })
  const branchNameFormatted = getFormattedChangeFileBranchName(
    args.targetBranchName
  )
  return allFileNames
    .filter(fileName => fileName.includes(branchNameFormatted))
    .map(fileName => path.join(changeFileFullRootDir, fileName))
}

/** Gets all of the file paths for each local change for all branches. */
export async function getAllLocalChangeFilePaths(args: {
  projectRootDir: string
}): Promise<string[]> {
  const changeFileFullRootDir = path.join(
    args.projectRootDir,
    changeFileDirectoryRoot
  )
  const allFileNames = await getFilesListInDirectory({
    path: changeFileFullRootDir
  })
  return allFileNames.map(fileName =>
    path.join(changeFileFullRootDir, fileName)
  )
}

/** Saves a change as `changes/<branch>_YYYY-MM-DD-HH-mm-ss.json` using UTC. */
export async function saveChangeFile(args: {
  projectRootDir: string
  currentBranchName: string
  file: ChangeFile
}): Promise<void> {
  const fileNameDelimiter = "_"
  const changeFileFullRootDir = path.join(
    args.projectRootDir,
    changeFileDirectoryRoot
  )
  const dateTimeStr = getFormattedChangeFileDateTimeStamp()
  const branchNameFormatted = getFormattedChangeFileBranchName(
    args.currentBranchName
  )
  const changeFileFileNameWithExtension = `${branchNameFormatted}${fileNameDelimiter}${dateTimeStr}.json`
  await writeJson({
    path: changeFileFullRootDir,
    fileName: changeFileFileNameWithExtension,
    data: args.file
  })
}

export async function readChangeFile(path: string): Promise<ChangeFile> {
  const rawChangeFile = await readJson(path)
  if (isChangeFile(rawChangeFile)) {
    return rawChangeFile
  }
  throw new Error(`Invalid change file found: ${path}.`)
}

export function isLocalChangeFile(changedFilePath: string) {
  return changedFilePath.startsWith(changeFileDirectoryRoot)
}

function getFormattedChangeFileDateTimeStamp(): string {
  return new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")
}

function getFormattedChangeFileBranchName(branchName: string): string {
  const dashChar = "-"
  const notAlphaNumOrDashChar = new RegExp("[^a-zA-Z0-9-]")
  return branchName.split(notAlphaNumOrDashChar).join(dashChar)
}

export async function deleteChangeFiles(args: {
  changeFilePaths: string[]
}): Promise<void> {
  await deleteFiles({ paths: args.changeFilePaths })
}
