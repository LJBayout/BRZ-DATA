import mongoose from 'mongoose';

/**
 * Rastreio: documento source cita/altera/revoga o documento target.
 * - sourceId: id do documento que faz a citação/alteração (ex.: acórdão, lei)
 * - targetId: id do documento citado/alterado (ex.: lei)
 * - relation: 'cita' | 'altera' | 'revoga'
 * - refText: trecho da ementa onde a referência foi encontrada (opcional)
 */
const traceSchema = new mongoose.Schema(
  {
    sourceId: { type: Number, required: true, index: true },
    targetId: { type: Number, required: true, index: true },
    relation: { type: String, enum: ['cita', 'altera', 'revoga'], required: true, index: true },
    refText: { type: String, default: '' },
  },
  { timestamps: false }
);

traceSchema.index({ targetId: 1, relation: 1 });
traceSchema.index({ sourceId: 1, relation: 1 });

export default mongoose.model('Trace', traceSchema);
