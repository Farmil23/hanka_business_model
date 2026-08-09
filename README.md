# Hanka

**Category:** Productivity  
**Capabilities:** Text Generation, Research

## Description
Delivers a secure, multi-tenant RAG assistant that answers complex technical questions by searching enterprise documents. It utilizes semantic caching and intelligent intent planning to provide fast, highly accurate research summaries.

## What this agent does
This enterprise-grade workflow retrieves and synthesizes internal knowledge across isolated tenant workspaces.
Clients connect their required AI providers, supply technical context, and interact via a secure chat interface.
Every run returns a deeply researched markdown response, complete with source document references and suggested follow-up questions.

## Use Cases
- Retrieve and summarize technical procedures from internal IT operation manuals.
- Instantly answer recurring enterprise architecture questions utilizing high-speed semantic caching.
- Safely process employee inquiries while automatically blocking sensitive PII data submissions.

## Integration Requirements
- **Framework:** Langgraph
- **Connections Required:** Google, OpenAI, Anthropic

## Permissions
- Reads incoming customer messages and configured business context.
- Writes replies, follow-up prompts, and handoff notes.
- No financial data access by default unless billing tools are connected.

## Client Experience
- **Input Surface:** Prompt-bar conversational AI.
- **Response Format:** A detailed, professionally formatted markdown response appears in the dashboard thread, complete with document citations and clickable follow-up questions.
- **Configuration:** Connect the required Google, OpenAI, and Anthropic integrations to enable vector embeddings and core LLM reasoning engines.

## Version History
**Version 1.0**
Version 1.0 includes prompt tuning and improved response reliability for production workflows.
