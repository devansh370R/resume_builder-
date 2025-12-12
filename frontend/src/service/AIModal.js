import api from '@/api';

export const AIChatSession = {
  async sendMessage(prompt) {
    // assumes you have POST /ai/chat {prompt}
    const response = await api.post('/ai/chat', { prompt });
    // match the shape RichTextEditor expects
    return {
      response: {
        text: () => response.data,   // data is already plain text/HTML
      },
    };
  },
};
