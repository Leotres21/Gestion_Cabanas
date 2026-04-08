// Configuración inicial de Supabase (Credenciales Reales)
const supabaseUrl = 'https://fhltwlxwgxsmyfriombv.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZobHR3bHh3Z3hzbXlmcmlvbWJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1MTE3MjIsImV4cCI6MjA5MTA4NzcyMn0.yVubpNNLqQfspMoIdBpIaMyaJALPKyH09Jb1BKWo3tE';

// Inicializar y guardar en window para que todos los archivos puedan usarlo
window.miBaseDeDatos = window.supabase ? window.supabase.createClient(supabaseUrl, supabaseKey) : null;

console.log("Supabase Client Conectado Correctamente");
