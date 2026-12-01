const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema(
    {
        fullName: { type: String, default: '' },
        homeCity: { type: String, default: '' },
        homeCountry: { type: String, default: '' },
        homeAirport: { type: String, default: '' },
        preferredLanguages: { type: [String], default: [] },
        travelInterests: { type: String, default: '' },
        travelStyle: { type: String, default: '' },
        budgetLevel: { type: String, default: '' },
        accessibilityNeeds: { type: String, default: '' },
        favouriteRegions: { type: String, default: '' },
        notes: { type: String, default: '' },
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        passwordHash: {
            type: String,
            required: true,
        },
        profile: {
            type: profileSchema,
            default: () => ({}),
        },
    },
    {
        timestamps: true,
    }
);

userSchema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.passwordHash;
        return ret;
    },
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
