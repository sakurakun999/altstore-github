var config = require('../config.js')
const { Octokit } = require("@octokit/rest")
const auth = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
const octokit = new Octokit(auth ? { auth } : {})

function findMatchingAsset(assets, app) {
  if (!Array.isArray(assets)) {
    return null
  }
  if (app.filenamePattern) {
    const pattern = new RegExp(app.filenamePattern)
    return assets.find(asset => pattern.test(asset.name)) || null
  }
  if (app.filename) {
    return assets.find(asset => app.filename === asset.name) || null
  }
  return assets.find(asset => asset.name.endsWith(".ipa")) || null
}

function resolveVersionNumber(release, asset, app) {
  if (app.versionRegex && asset) {
    const match = asset.name.match(new RegExp(app.versionRegex))
    if (match) {
      return match[1] || match[0]
    }
  }
  var versionNumber = release.tag_name
  // trim v from tag name
  if (versionNumber.startsWith("v")) {
    versionNumber = versionNumber.substring(1)
  }
  // trim the -N of a patch release (v5.0.9-1): it ships the same
  // CFBundleShortVersionString, and AltStore refuses to install an app
  // whose version differs from the one in the source
  versionNumber = versionNumber.replace(/-\d+$/, "")
  return versionNumber
}

var apps = config.get("apps").map(app => {
  return octokit.repos
    .listReleases({
      owner: app.githubOwner,
      repo: app.githubRepository,
      per_page: 20,
    })
    .then(data => {
      var altstoreApp = {
        name: app.name,
        bundleIdentifier: app.bundleIdentifier,
        developerName: app.developerName,
        localizedDescription: app.localizedDescription,
        iconURL: app.iconURL,
        versions: []
      }
      if (app.subtitle) {
        altstoreApp.subtitle = app.subtitle
      }
      if (app.tintColor) {
        altstoreApp.tintColor = app.tintColor
      }
      if (app.appPermissions) {
        altstoreApp.appPermissions = app.appPermissions
      }
      if (app.screenshotURLs) {
        altstoreApp.screenshotURLs = app.screenshotURLs
      }

      const releases = (Array.isArray(data.data) ? data.data : [data.data])
        .filter(r => r && !r.draft && (!app.skipPrerelease || !r.prerelease))

      let matchedRelease = null
      let matchedAsset = null
      for (const candidate of releases) {
        const asset = findMatchingAsset(candidate.assets, app)
        if (asset) {
          matchedRelease = candidate
          matchedAsset = asset
          break
        }
      }

      if (matchedRelease && matchedAsset) {
        var versionNumber = resolveVersionNumber(matchedRelease, matchedAsset, app)
        var localizedDescription = matchedRelease.body || ""
        if (app.prependReleaseName && matchedRelease.name && !localizedDescription.startsWith(matchedRelease.name)) {
          localizedDescription = localizedDescription
            ? `${matchedRelease.name}\n\n${localizedDescription}`
            : matchedRelease.name
        }
        var version = {
          version: versionNumber,
          date: matchedRelease.published_at,
          localizedDescription: localizedDescription,
          downloadURL: matchedAsset.browser_download_url,
          size: matchedAsset.size
        }
        if (app.minOSVersion) {
          version.minOSVersion = app.minOSVersion
        }
        altstoreApp.versions.push(version)
      }
      return Promise.resolve(altstoreApp)
    })
    .catch(err => {
      return Promise.reject(err)
    })
})

module.exports = Promise
  .all(apps)
  .then(results => {
    var repository = {
      ...config.get("repo"),
      apps: [],
      news: config.get("news")
    }
    results.map(app => {
      repository.apps.push(app)
    })
    return repository
  })
