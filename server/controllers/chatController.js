const Report = require('../models/Report');

function extractTrackingId(message) {
  const match = message.match(/\bPE-\d+\b/i);
  return match ? match[0].toUpperCase() : null;
}

function buildFallbackAnswer(message, requestedTrackingId, reportContext) {
  if (requestedTrackingId) {
    if (reportContext.startsWith('{')) {
      try {
        const report = JSON.parse(reportContext);
        return `Report ${report.trackingId} is titled "${report.title}". Its current status is ${report.status}. Category: ${report.category}. Location: ${report.location}. Use the dashboard or Citizen Portal to follow the latest updates.`;
      } catch {
        // Continue with the not-found response below.
      }
    }
    return `I could not find report ${requestedTrackingId}. Check that the tracking ID is exact and starts with PE-. You can also search it in the Citizen Dashboard.`;
  }

  const text = message.toLowerCase();
  if (text.includes('report') || text.includes('issue') || text.includes('complain')) {
    return 'Sign in to the Citizen Dashboard, choose "Create Report", and add a title, category, location, description, and photo if available. You will receive a tracking ID starting with PE-.';
  }
  if (text.includes('tracking') || text.includes('track') || text.includes('status')) {
    return 'Enter a tracking ID such as PE-123456 in the report search or tracking page to check a report’s status.';
  }
  if (text.includes('hello') || text.includes('hi') || text.includes('hey')) {
    return 'Hi! I can help you report a city issue or explain how to track a report with a PE- tracking ID.';
  }
  return 'I can help with PublicEye reports, city issue categories, and tracking IDs. If you share a tracking ID like PE-123456, I can help you look it up in the app.';
}

async function chat(req, res, next) {
  try {
    const { message, trackingId } = req.body;
    if (typeof message !== 'string' || !message.trim() || message.length > 4000) {
      return res.status(400).json({ message: 'A message between 1 and 4000 characters is required.' });
    }

    const requestedTrackingId = typeof trackingId === 'string' && trackingId.trim()
      ? trackingId.trim().toUpperCase()
      : extractTrackingId(message);
    let reportContext = 'No report tracking ID was provided.';

    if (requestedTrackingId) {
      const report = await Report.findOne({ trackingId: requestedTrackingId })
        .select('trackingId title description category location status statusHistory createdAt');
      reportContext = report
        ? JSON.stringify({
          trackingId: report.trackingId,
          title: report.title,
          description: report.description,
          category: report.category,
          location: report.location,
          status: report.status,
          statusHistory: report.statusHistory,
          createdAt: report.createdAt
        })
        : `No report was found for tracking ID ${requestedTrackingId}.`;
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.json({
        answer: buildFallbackAnswer(message, requestedTrackingId, reportContext),
        trackingId: requestedTrackingId,
        fallback: true
      });
    }

    const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    let response;
    try {
      response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are PublicEye, a concise and helpful smart-city governance assistant. Answer citizen questions clearly. Use only the supplied report details for tracking requests; never invent report statuses. If the report was not found, explain how to verify the tracking ID. Do not claim to submit or change reports.'
            },
            {
              role: 'user',
              content: `Citizen message: ${message.trim()}\n\nReport information from PublicEye database: ${reportContext}`
            }
          ],
          temperature: 0.4
        })
      });
    } catch (error) {
      if (error.name === 'TimeoutError' || error.name === 'AbortError') {
        return res.status(504).json({ message: 'The chatbot request timed out. Please try again.' });
      }
      return res.json({
        answer: buildFallbackAnswer(message, requestedTrackingId, reportContext),
        trackingId: requestedTrackingId,
        fallback: true
      });
    }

    if (!response.ok) {
      const detail = await response.text();
      console.error(`Chat provider returned ${response.status}: ${detail}`);
      return res.json({
        answer: buildFallbackAnswer(message, requestedTrackingId, reportContext),
        trackingId: requestedTrackingId,
        fallback: true
      });
    }

    const result = await response.json();
    const answer = result.choices && result.choices[0] &&
      result.choices[0].message && result.choices[0].message.content;
    if (typeof answer !== 'string' || !answer.trim()) {
      return res.status(502).json({ message: 'The chatbot provider returned an empty response.' });
    }

    return res.json({ answer: answer.trim(), trackingId: requestedTrackingId });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      return res.status(504).json({ message: 'The chatbot request timed out. Please try again.' });
    }
    return next(error);
  }
}

module.exports = { chat };
