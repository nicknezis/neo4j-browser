# Neo4j Browser Custom Stream Frames Plugin System

This document describes how to create custom Stream Frames for Neo4j Browser using the plugin system.

## Overview

The plugin system allows external users to extend Neo4j Browser with custom commands and stream frames without modifying the Neo4j Browser source code. Users can:

1. Create custom commands with the `:` prefix (e.g., `:mycommand`)
2. Render custom React components in the stream
3. Access frame data, connection information, and plugin configuration

## Quick Start

### 1. Create a Plugin Directory Structure

After building Neo4j Browser, create a `plugins` directory in the `dist` folder:

```
dist/
├── plugins/
│   ├── index.json
│   └── my-plugin/
│       ├── plugin.json
│       └── main.js
├── index.html
├── app-[hash].js
└── ...
```

### 2. Create the Plugins Index (index.json)

Create `dist/plugins/index.json` to list available plugins:

```json
{
  "plugins": [
    "my-plugin"
  ]
}
```

### 3. Create the Plugin Manifest (plugin.json)

Each plugin needs a `plugin.json` manifest file:

```json
{
  "id": "my-plugin",
  "name": "My Custom Plugin",
  "version": "1.0.0",
  "description": "Description of what my plugin does",
  "author": "Your Name",
  "license": "MIT",
  "main": "main.js",
  "commands": [
    {
      "name": "mycommand",
      "description": "What this command does"
    }
  ],
  "config": {
    "customOption": "value"
  }
}
```

### 4. Create the Plugin Component (main.js)

Create a JavaScript file that exports a React component:

```javascript
(function() {
  'use strict';

  var React = window.React;

  function MyPluginFrame(props) {
    var frame = props.frame;
    var args = frame.pluginArgs || [];
    var config = frame.pluginConfig || {};

    return React.createElement('div', { style: { padding: '20px' } },
      React.createElement('h2', null, 'My Custom Frame'),
      React.createElement('p', null, 'Command: ' + frame.cmd),
      React.createElement('p', null, 'Arguments: ' + args.join(', '))
    );
  }

  // Register the plugin
  var callbackName = '__neo4jPlugin_' + 'my_plugin';
  if (typeof window[callbackName] === 'function') {
    window[callbackName]({ default: MyPluginFrame });
  }
})();
```

## Plugin Manifest Reference

### Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier (alphanumeric, dashes, underscores only) |
| `name` | string | Display name of the plugin |
| `version` | string | Plugin version (semver recommended) |
| `main` | string | Main JavaScript file (relative to plugin directory) |
| `commands` | array | List of commands the plugin handles |

### Optional Fields

| Field | Type | Description |
|-------|------|-------------|
| `description` | string | Description of what the plugin does |
| `author` | string | Author name or organization |
| `license` | string | License type |
| `config` | object | Custom configuration passed to the frame |

### Command Definition

Each command in the `commands` array has:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Command name without `:` prefix |
| `description` | string | Yes | Help text for the command |
| `pattern` | string | No | Regex pattern for complex command matching |

## Frame Component Props

Your plugin component receives the following props:

```typescript
interface PluginFrameProps {
  frame: {
    cmd: string;              // Full command string (e.g., ":mycommand arg1 arg2")
    type: string;             // Frame type (e.g., "plugin:my-plugin")
    pluginId: string;         // Your plugin ID
    pluginCommand: string;    // Command name that triggered this frame
    pluginArgs: string[];     // Parsed command arguments
    pluginConfig: object;     // Config from your plugin.json
    useDb: string | null;     // Current database
    id: string;               // Frame ID
    ts: number;               // Timestamp
  };
  activeConnectionData: {
    host: string;
    username: string;
    // ... connection details
  } | null;
  stack: Frame[];             // Frame history stack
  isFullscreen: boolean;      // Fullscreen state
  isCollapsed: boolean;       // Collapsed state
  setExportItems: Function;   // Set export options for the frame
}
```

## Reserved Command Names

The following command names are reserved and cannot be used:

- `clear`, `help`, `play`, `history`, `schema`, `sysinfo`, `style`
- `param`, `params`, `config`, `server`, `guide`, `queries`, `debug`, `use`, `dbs`

## Advanced: Pattern Matching

For commands with arguments, use regex patterns:

```json
{
  "commands": [
    {
      "name": "search",
      "description": "Search for something",
      "pattern": "^search\\s+.+"
    }
  ]
}
```

The pattern `^search\\s+.+` matches `:search <anything>`.

## Advanced: Using Configuration

Pass configuration through your manifest:

```json
{
  "config": {
    "apiEndpoint": "https://api.example.com",
    "maxResults": 100,
    "theme": {
      "primaryColor": "#4CAF50"
    }
  }
}
```

Access it in your component:

```javascript
function MyPluginFrame(props) {
  var config = props.frame.pluginConfig;
  var apiEndpoint = config.apiEndpoint;
  // ...
}
```

## Styling Your Plugin

You can use inline styles or create CSS classes. Neo4j Browser provides theme colors via CSS variables, but for simplicity, inline styles are recommended:

```javascript
var styles = {
  container: {
    padding: '20px',
    backgroundColor: '#f5f5f5',
    borderRadius: '4px'
  },
  title: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333'
  }
};

function MyPluginFrame(props) {
  return React.createElement('div', { style: styles.container },
    React.createElement('h2', { style: styles.title }, 'My Plugin')
  );
}
```

## Example Plugin

See the `hello-world` directory for a complete example plugin that demonstrates:

- Basic command registration (`:hello`)
- Command with arguments (`:greet <name>`)
- Accessing frame data and configuration
- Styled output with multiple sections

## Installation

1. Build Neo4j Browser: `npm run build`
2. Copy the `plugins-example` directory to `dist/plugins`
3. Rename `plugins-example` to `plugins`
4. Serve the `dist` directory with a web server

```bash
# Example using Node.js http-server
cd dist
npx http-server -p 8080
```

5. Open Neo4j Browser and try `:hello` or `:greet World`

## Troubleshooting

### Plugin Not Loading

1. Check browser console for errors
2. Verify `plugins/index.json` exists and lists your plugin
3. Verify `plugins/your-plugin/plugin.json` is valid JSON
4. Check the callback name matches your plugin ID (replace `-` with `_`)

### Command Not Recognized

1. Verify the command name doesn't conflict with built-in commands
2. Check the command is listed in `plugin.json` commands array
3. If using a pattern, test the regex matches your input

### Component Not Rendering

1. Check browser console for React errors
2. Verify your component returns valid React elements
3. Ensure you're using `React.createElement` correctly

## Security Considerations

- Plugins run in the same context as Neo4j Browser
- Only install plugins from trusted sources
- Plugin code has access to the browser's connection data
- Review plugin source code before installation
