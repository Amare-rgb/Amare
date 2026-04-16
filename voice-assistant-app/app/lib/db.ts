import { Pool, QueryResult, QueryResultRow } from 'pg';

const pool = new Pool({
  connectionString: process.env.POSTGRES_URL,
});

// Type definitions for voice commands
export interface VoiceCommand {
  id: number;
  user_id: number;
  command: string;
  action_executed: string;
  status: string;
  created_at: Date;
}

export interface ChatMessage {
  id: number;
  user_id: number;
  message: string;
  response: string;
  created_at: Date;
}

export interface VoiceCommandInsert {
  userId: number;
  command: string;
  actionExecuted: string;
  status?: string;
}

export interface ChatMessageInsert {
  userId: number;
  message: string;
  response: string;
}

// Generic query function with proper typing
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string, 
  params?: (string | number | boolean | Date | null)[]
): Promise<QueryResult<T>> {
  const start = Date.now();
  try {
    const res = await pool.query<T>(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Query error:', { text, error });
    throw error;
  }
}

// Get voice commands with pagination
export async function getVoiceCommands(limit: number = 50, offset: number = 0): Promise<VoiceCommand[]> {
  const result = await query<VoiceCommand>(
    'SELECT * FROM voice_commands ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return result.rows;
}

// Get voice command by ID
export async function getVoiceCommandById(id: number): Promise<VoiceCommand | null> {
  const result = await query<VoiceCommand>(
    'SELECT * FROM voice_commands WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

// Save voice command with status
export async function saveVoiceCommand(
  command: string, 
  actionExecuted: string, 
  userId: number = 1,
  status: string = 'success'
): Promise<VoiceCommand> {
  const result = await query<VoiceCommand>(
    'INSERT INTO voice_commands (user_id, command, action_executed, status) VALUES ($1, $2, $3, $4) RETURNING *',
    [userId, command, actionExecuted, status]
  );
  return result.rows[0];
}

// Update voice command status
export async function updateVoiceCommandStatus(
  id: number, 
  status: string
): Promise<VoiceCommand | null> {
  const result = await query<VoiceCommand>(
    'UPDATE voice_commands SET status = $1 WHERE id = $2 RETURNING *',
    [status, id]
  );
  return result.rows[0] || null;
}

// Delete voice command
export async function deleteVoiceCommand(id: number): Promise<boolean> {
  const result = await query(
    'DELETE FROM voice_commands WHERE id = $1',
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

// Save chat message
export async function saveChatMessage(
  userId: number, 
  message: string, 
  response: string
): Promise<ChatMessage> {
  const result = await query<ChatMessage>(
    'INSERT INTO chat_messages (user_id, message, response) VALUES ($1, $2, $3) RETURNING *',
    [userId, message, response]
  );
  return result.rows[0];
}

// Get chat history with pagination
export async function getChatHistory(
  limit: number = 50, 
  offset: number = 0,
  userId?: number
): Promise<ChatMessage[]> {
  let sql = 'SELECT * FROM chat_messages';
  const params: (number | string)[] = [];
  
  if (userId) {
    sql += ' WHERE user_id = $1';
    params.push(userId);
    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);
  } else {
    sql += ` ORDER BY created_at DESC LIMIT $1 OFFSET $2`;
    params.push(limit, offset);
  }
  
  const result = await query<ChatMessage>(sql, params);
  return result.rows;
}

// Get chat message by ID
export async function getChatMessageById(id: number): Promise<ChatMessage | null> {
  const result = await query<ChatMessage>(
    'SELECT * FROM chat_messages WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

// Delete chat message
export async function deleteChatMessage(id: number): Promise<boolean> {
  const result = await query(
    'DELETE FROM chat_messages WHERE id = $1',
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

// Get statistics
export interface DashboardStats {
  totalVoiceCommands: number;
  totalChatMessages: number;
  recentVoiceCommands: VoiceCommand[];
  recentChatMessages: ChatMessage[];
}

export async function getDashboardStats(limit: number = 10): Promise<DashboardStats> {
  const [voiceCountResult, chatCountResult, recentVoiceResult, recentChatResult] = await Promise.all([
    query<{ count: string }>('SELECT COUNT(*) as count FROM voice_commands'),
    query<{ count: string }>('SELECT COUNT(*) as count FROM chat_messages'),
    query<VoiceCommand>(
      'SELECT * FROM voice_commands ORDER BY created_at DESC LIMIT $1',
      [limit]
    ),
    query<ChatMessage>(
      'SELECT * FROM chat_messages ORDER BY created_at DESC LIMIT $1',
      [limit]
    ),
  ]);

  return {
    totalVoiceCommands: parseInt(voiceCountResult.rows[0]?.count || '0'),
    totalChatMessages: parseInt(chatCountResult.rows[0]?.count || '0'),
    recentVoiceCommands: recentVoiceResult.rows,
    recentChatMessages: recentChatResult.rows,
  };
}

// Search voice commands
export async function searchVoiceCommands(
  searchTerm: string,
  limit: number = 20
): Promise<VoiceCommand[]> {
  const result = await query<VoiceCommand>(
    `SELECT * FROM voice_commands 
     WHERE command ILIKE $1 OR action_executed ILIKE $1 
     ORDER BY created_at DESC LIMIT $2`,
    [`%${searchTerm}%`, limit]
  );
  return result.rows;
}

// Search chat messages
export async function searchChatMessages(
  searchTerm: string,
  limit: number = 20
): Promise<ChatMessage[]> {
  const result = await query<ChatMessage>(
    `SELECT * FROM chat_messages 
     WHERE message ILIKE $1 OR response ILIKE $1 
     ORDER BY created_at DESC LIMIT $2`,
    [`%${searchTerm}%`, limit]
  );
  return result.rows;
}

// Get voice command analytics
export interface VoiceCommandAnalytics {
  command: string;
  count: number;
}

export async function getVoiceCommandAnalytics(limit: number = 10): Promise<VoiceCommandAnalytics[]> {
  const result = await query<VoiceCommandAnalytics>(
    `SELECT command, COUNT(*) as count 
     FROM voice_commands 
     GROUP BY command 
     ORDER BY count DESC 
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

// Clean old records
export async function cleanOldRecords(daysToKeep: number = 30): Promise<{
  voiceCommandsDeleted: number;
  chatMessagesDeleted: number;
}> {
  const voiceResult = await query(
    `DELETE FROM voice_commands 
     WHERE created_at < NOW() - INTERVAL '${daysToKeep} days'`
  );
  
  const chatResult = await query(
    `DELETE FROM chat_messages 
     WHERE created_at < NOW() - INTERVAL '${daysToKeep} days'`
  );
  
  return {
    voiceCommandsDeleted: voiceResult.rowCount ?? 0,
    chatMessagesDeleted: chatResult.rowCount ?? 0,
  };
}

// Get connection pool status
export async function getPoolStatus() {
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  };
}

// Close pool (useful for graceful shutdown)
export async function closePool(): Promise<void> {
  await pool.end();
}

export default pool;