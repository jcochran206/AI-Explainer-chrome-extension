<img src="src/assets/img/icon-128.png" width="64"/>

# AI Explainer Chrome Extension

A Chrome extension that uses OpenAI's GPT-4o-mini model to extract and summarize web page content with AI-powered analysis.

## Features

- **AI-Powered Summarization**: Uses OpenAI's GPT-4o-mini model to generate concise summaries of web page content
- **Floating Action Button**: A 🤖 icon appears on web pages when an API key is configured
- **Secure API Key Management**: Store and manage your OpenAI API key securely in the extension popup
- **Smart Content Extraction**: Automatically extracts main content from web pages, filtering out navigation and ads
- **Beautiful UI**: Modern, responsive interface with loading states and error handling

## Installation

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the extension:
   ```bash
   npm run build
   ```
4. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" and select the `build` folder

## Setup

1. **Get an OpenAI API Key**:

   - Visit [OpenAI's website](https://platform.openai.com/api-keys)
   - Create an account and generate an API key
   - Copy your API key

2. **Configure the Extension**:
   - Click the extension icon in your browser toolbar
   - Enter your OpenAI API key in the "OpenAI API Key" field
   - Click "Save"
   - The 🤖 icon will appear on web pages once the API key is saved

## Usage

1. **Enable/Disable**: Use the toggle in the popup to enable or disable the extension
2. **Generate Summaries**: Click the 🤖 icon on any webpage to extract content and generate an AI summary
3. **View Results**: The summary appears in a modal dialog with both the AI summary and original content
4. **Manage API Key**: Use the popup to save, clear, or update your API key

## How It Works

1. **Content Extraction**: The extension intelligently extracts main content from web pages, removing navigation, ads, and other non-essential elements
2. **AI Processing**: Extracted text is sent to OpenAI's GPT-4o-mini model with a prompt to generate a concise summary
3. **Result Display**: The AI-generated summary is displayed alongside the original content in a user-friendly dialog

## Technical Details

- **Frontend**: React 18 with modern CSS
- **Content Script**: Vanilla JavaScript for DOM manipulation and API calls
- **Storage**: Chrome Extension Storage API for secure API key storage
- **API**: OpenAI Chat Completions API with GPT-4o-mini model
- **Permissions**: Requires `activeTab` and `storage` permissions

## Security

- API keys are stored locally using Chrome's secure storage API
- No data is sent to external servers except OpenAI's API
- API keys are never logged or exposed in console output

## Development

- **Build**: `npm run build`
- **Development Server**: `npm start`
- **Code Formatting**: `npm run prettier`

## Troubleshooting

- **Icon not appearing**: Make sure you've saved a valid OpenAI API key
- **API errors**: Verify your API key is correct and has sufficient credits
- **No content extracted**: Some pages may have limited text content or complex layouts

## License

MIT License - see LICENSE file for details.
