import mongoose from 'mongoose';

const refSchema = new mongoose.Schema(
  { type: String, ref: String, relation: String },
  { _id: false }
);

const regulationSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, index: true },
    urn: { type: String, required: true, index: true },
    title: { type: String, default: '' },
    authority: { type: String, index: true }, // e.g. Federal, State, Municipal, Estadual
    type: { type: String, default: '' },
    status: { type: String, default: '' },
    ementa: { type: String, default: '' },
    // Mapeamento URN (preenchido por job ou sob demanda)
    urnKind: { type: String, index: true }, // legislacao | jurisprudencia | desconhecido
    urnDocType: { type: String, default: '' }, // lei, decreto, acordao, etc.
    // Referências extraídas da ementa (preenchido por job)
    referencias: [refSchema],
  },
  { timestamps: false }
);

regulationSchema.index({ authority: 1, id: 1 });
regulationSchema.index({ urnKind: 1, id: 1 });
regulationSchema.index({ title: 'text', ementa: 'text' });

export default mongoose.model('Regulation', regulationSchema);
