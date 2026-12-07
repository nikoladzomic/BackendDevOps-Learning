import api from './axiosInstance'

export interface ChatTurn {
  role: 'user' | 'model'
  text: string
}

export async function sendChat(message: string, history: ChatTurn[]): Promise<string> {
  const res = await api.post<{ reply: string }>('/chat', { message, history })
  return res.data.reply
}