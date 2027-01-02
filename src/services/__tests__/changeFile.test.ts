// Copyright 2026 MFB Technologies, Inc.

import * as fs from "node:fs/promises"
import os from "os"
import path from "path"

import { publish } from "../../commands/publish"
import { getBranchesChangeFiles, saveChangeFile } from "../changeFile"
import { writeJson } from "../fileSystem"

describe("change file names", () => {
  let projectRootDir: string
  let changesDir: string
  const branch = "fix/utc"
  const legacyName = "fix-utc_2026-0-1-1-2-3.json"
  const utcName = "fix-utc_2026-01-01-03-04-05.json"

  beforeEach(async () => {
    projectRootDir = await fs.mkdtemp(path.join(os.tmpdir(), "ccg-change-"))
    changesDir = path.join(projectRootDir, "changes")
  })

  afterEach(async () => {
    jest.restoreAllMocks()
    jest.useRealTimers()
    await fs.rm(projectRootDir, { recursive: true, force: true })
  })

  it("writes a zero-padded UTC timestamp even when it is still December locally", async () => {
    jest.useFakeTimers({ now: new Date("2026-01-01T03:04:05Z") })
    // Simulate UTC-03:30 even on a machine running in UTC.
    jest.spyOn(Date.prototype, "getFullYear").mockReturnValue(2025)
    jest.spyOn(Date.prototype, "getMonth").mockReturnValue(11)
    jest.spyOn(Date.prototype, "getDate").mockReturnValue(31)
    jest.spyOn(Date.prototype, "getHours").mockReturnValue(23)
    jest.spyOn(Date.prototype, "getMinutes").mockReturnValue(34)

    await saveChangeFile({
      projectRootDir,
      currentBranchName: branch,
      file: { changes: [] }
    })

    expect(await fs.readdir(changesDir)).toEqual([utcName])
  })

  it("finds, publishes and removes both legacy and UTC change files", async () => {
    jest.spyOn(process, "cwd").mockReturnValue(projectRootDir)
    await writeJson({
      path: projectRootDir,
      fileName: "package.json",
      data: { name: "example", version: "1.0.0" }
    })
    const names = [legacyName, utcName]
    for (const fileName of names) {
      await writeJson({
        path: changesDir,
        fileName,
        data: {
          changes: [
            { packageName: "example", type: "PATCH", comment: fileName }
          ]
        }
      })
    }

    const files = await getBranchesChangeFiles({
      projectRootDir,
      targetBranchName: branch
    })
    expect(files.sort()).toEqual(
      names.map(name => path.join(changesDir, name)).sort()
    )

    await publish({ apply: true })

    const log = await fs.readFile(
      path.join(projectRootDir, "CHANGELOG.md"),
      "utf8"
    )
    for (const name of names) {
      expect(log).toContain(name)
    }
    expect(await fs.readdir(changesDir)).toEqual([])
  })
})
