/**
 * Hello World Plugin for Neo4j Browser
 *
 * This is an example plugin demonstrating how to create custom stream frames.
 *
 * The plugin registers itself by calling the window callback that Neo4j Browser
 * sets up when loading the plugin.
 */
(function() {
  'use strict';

  // Access React from the global window object (provided by Neo4j Browser)
  var React = window.React;
  var createElement = React.createElement;

  /**
   * Styled container for the plugin content
   */
  var containerStyle = {
    padding: '20px',
    fontFamily: 'Open Sans, sans-serif',
    backgroundColor: '#f8f9fa',
    borderRadius: '4px',
    margin: '10px'
  };

  var titleStyle = {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '16px'
  };

  var messageStyle = {
    fontSize: '16px',
    color: '#666',
    lineHeight: '1.6'
  };

  var infoBoxStyle = {
    backgroundColor: '#e3f2fd',
    border: '1px solid #2196f3',
    borderRadius: '4px',
    padding: '12px',
    marginTop: '16px'
  };

  var infoTitleStyle = {
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: '8px'
  };

  var codeStyle = {
    backgroundColor: '#263238',
    color: '#aed581',
    padding: '8px 12px',
    borderRadius: '4px',
    fontFamily: 'Fira Code, Monaco, monospace',
    fontSize: '14px',
    display: 'inline-block',
    marginTop: '8px'
  };

  /**
   * HelloWorldFrame - The main component for this plugin
   *
   * @param {Object} props - Plugin frame props
   * @param {Object} props.frame - Frame data from Neo4j Browser
   * @param {string} props.frame.cmd - The command that triggered this frame
   * @param {string[]} props.frame.pluginArgs - Arguments passed to the command
   * @param {Object} props.frame.pluginConfig - Plugin configuration from manifest
   */
  function HelloWorldFrame(props) {
    var frame = props.frame;
    var args = frame.pluginArgs || [];
    var config = frame.pluginConfig || {};
    var command = frame.pluginCommand || 'hello';

    // Parse the name from greet command arguments
    var name = args.length > 0 ? args.join(' ') : 'World';
    var greeting = config.defaultGreeting || 'Hello';

    // Determine what to display based on the command
    var isGreetCommand = command === 'greet' || frame.cmd.toLowerCase().includes('greet');

    var content;

    if (isGreetCommand) {
      content = createElement('div', { style: containerStyle },
        createElement('div', { style: titleStyle }, greeting + ', ' + name + '!'),
        createElement('div', { style: messageStyle },
          'This custom stream frame was triggered by the ',
          createElement('code', { style: codeStyle }, ':greet'),
          ' command.'
        ),
        createElement('div', { style: infoBoxStyle },
          createElement('div', { style: infoTitleStyle }, 'Command Details'),
          createElement('div', null,
            createElement('strong', null, 'Full Command: '),
            createElement('code', { style: codeStyle }, frame.cmd)
          ),
          createElement('div', { style: { marginTop: '8px' } },
            createElement('strong', null, 'Arguments: '),
            createElement('code', { style: codeStyle }, JSON.stringify(args))
          )
        )
      );
    } else {
      content = createElement('div', { style: containerStyle },
        createElement('div', { style: titleStyle }, 'Hello from Custom Plugin!'),
        createElement('div', { style: messageStyle },
          'This is a custom stream frame created by the Hello World plugin. ',
          'It demonstrates how external users can extend Neo4j Browser with their own commands and frames.'
        ),
        createElement('div', { style: infoBoxStyle },
          createElement('div', { style: infoTitleStyle }, 'Available Commands'),
          createElement('ul', { style: { margin: '8px 0', paddingLeft: '20px' } },
            createElement('li', null,
              createElement('code', { style: codeStyle }, ':hello'),
              ' - Display this welcome message'
            ),
            createElement('li', { style: { marginTop: '8px' } },
              createElement('code', { style: codeStyle }, ':greet <name>'),
              ' - Greet someone by name'
            )
          )
        ),
        createElement('div', { style: { ...infoBoxStyle, backgroundColor: '#e8f5e9', borderColor: '#4caf50' } },
          createElement('div', { style: { ...infoTitleStyle, color: '#388e3c' } }, 'Plugin Info'),
          createElement('div', null,
            createElement('strong', null, 'Plugin ID: '),
            frame.pluginId || 'hello-world'
          ),
          createElement('div', { style: { marginTop: '4px' } },
            createElement('strong', null, 'Database: '),
            frame.useDb || '(default)'
          )
        )
      );
    }

    return content;
  }

  // Register the plugin by calling the global callback
  // Neo4j Browser sets up this callback when loading the plugin
  var callbackName = '__neo4jPlugin_hello_world';

  if (typeof window[callbackName] === 'function') {
    window[callbackName]({
      default: HelloWorldFrame
    });
  } else {
    console.error('Hello World Plugin: Registration callback not found. Make sure the plugin is loaded correctly.');
  }
})();
