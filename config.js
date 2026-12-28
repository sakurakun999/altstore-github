var convict = require('convict');

convict.addFormat({
  name: 'nullable-string',
  validate: function(val) {
    if (val !== null && typeof val !== 'string') {
      throw new Error('must be of type String or null');
    }
  }
});

convict.addFormat({
  name: 'nullable-boolean',
  validate: function(val) {
    if (val !== null && typeof val !== 'boolean') {
      throw new Error('must be of type Boolean or null');
    }
  }
});

convict.addFormat({
  name: 'nullable-object',
  validate: function(val) {
    if (val !== null && (typeof val !== 'object' || Array.isArray(val))) {
      throw new Error('must be of type Object or null');
    }
  }
});

convict.addFormat({
  name: 'nullable-array',
  validate: function(val) {
    if (val !== null && !Array.isArray(val)) {
      throw new Error('must be of type Array or null');
    }
  }
});

convict.addFormat({
  name: 'source-array',
  validate: function(sources, schema) {
    if (!Array.isArray(sources)) {
      throw new Error('must be of type Array');
    }

    for (const source of sources) {
      convict(schema.children).load(source).validate();
    }
  }
})

// Define a schema
var config = convict({
  config: {
    doc: "User specified config file to merge with",
    format: String,
    default: "config.json",
    env: "CONFIG_FILE",
    arg: "config"
  },
  ip: {
    doc: "The IP address to bind.",
    format: "ipaddress",
    default: "127.0.0.1",
    env: "IP_ADDRESS",
    arg: "ip"
  },
  port: {
    doc: "The port to bind.",
    format: "port",
    default: 8080,
    env: "PORT",
    arg: "port"
  },
  repo: {
    doc: "Repository information",
    format: Object,
    default: null
  },
  apps: {
    doc: "Apps in the repository.",
    format: "source-array",
    default: [], 
    children: {
      name: {
        doc: "App name",
        format: String,
        default: null
      },
      bundleIdentifier: {
        doc: "App bundle identifier",
        format: String,
        default: null
      },
      filename: {
        doc: "Filename",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      filenamePattern: {
        doc: "Regex pattern to match release asset filename",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      versionRegex: {
        doc: "Regex to extract AltStore version from matched asset filename",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      prependReleaseName: {
        doc: "Prepend GitHub release name to version localizedDescription",
        format: Boolean,
        default: false
      },
      githubOwner: {
        doc: "App github owner",
        format: String,
        default: null
      },
      githubRepository: {
        doc: "App github repository name where releases reside",
        format: String,
        default: null
      },
      skipPrerelease: {
        doc: "If true, any github release marked 'pre-release' will be skipped",
        format: Boolean,
        default: false
      },
      beta: {
        doc: "App is labeled as beta",
        format: Boolean,
        default: false
      },
      developerName: {
        doc: "App developer",
        format: String,
        default: null
      },
      subtitle: {
        doc: "App subtitle",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      localizedDescription: {
        doc: "App description",
        format: String,
        default: null
      },
      iconURL: {
        doc: "App icon",
        format: String,
        default: null
      },
      tintColor: {
        doc: "App color",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      minOSVersion: {
        doc: "App minimum iOS version support",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      appPermissions: {
        doc: "App permissions",
        format: "nullable-object",
        nullable: true,
        default: null
      },
      screenshotURLs: {
        doc: "App screenshots",
        format: "nullable-array",
        nullable: true,
        default: null
      }
    }
  },
  news: {
    doc: "Repo news to show to users",
    format: "source-array",
    default: [],
    children: {
      title: {
        doc: "News title",
        format: String,
        default: null
      },
      identifier: {
        doc: "News slug",
        format: String,
        default: null
      },
      caption: {
        doc: "News caption",
        format: String,
        default: null
      },
      tintColor: {
        doc: "News tint color",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      imageURL: {
        doc: "News image URL",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      appID: {
        doc: "News associated bundle id",
        format: "nullable-string",
        nullable: true,
        default: null
      },
      date: {
        doc: "News date in YYYY-MM-DD format",
        format: "nullable-string", //TODO: check date format
        nullable: true,
        default: null
      },
      notify: {
        doc: "Notify user of this news item",
        format: "nullable-boolean",
        nullable: true,
        default: false
      },
      url: {
        doc: "Link to open when tapped",
        format: "nullable-string",
        nullable: true,
        default: null
      }
    }
  }
})

// Load environment dependent configuration
const user = config.get('config')
if (user) {
  config.loadFile(user)
} else {
  console.error("No config file loaded!")
}

// Perform validation
config.validate({allowed: 'strict'})

module.exports = config
