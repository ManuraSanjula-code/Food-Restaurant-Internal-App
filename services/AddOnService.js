const AddOn = require('../models/AddOn');

class AddOnService {
    async getAllAddOns(filters = {}, pagination = {}) {
        try {
            const page = parseInt(pagination.page) || 1;
            const limit = parseInt(pagination.limit) || 10;
            const skip = (page - 1) * limit;

            // Build query
            let query = AddOn.find(filters);

            // Apply pagination
            query = query.skip(skip).limit(limit);

            // Populate related data
            query = query.populate('compatibleProducts');

            // Execute query
            const addOns = await query.exec();

            // Get total count for pagination
            const total = await AddOn.countDocuments(filters);
            const totalPages = Math.ceil(total / limit);

            return {
                addOns,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            };
        } catch (error) {
            throw new Error(`Error fetching add-ons: ${error.message}`);
        }
    }

    async getAddOnById(id) {
        try {
            const addOn = await AddOn.findById(id).populate('compatibleProducts');
            if (!addOn) {
                throw new Error('Add-on not found');
            }
            return addOn;
        } catch (error) {
            throw new Error(`Error fetching add-on: ${error.message}`);
        }
    }

    async createAddOn(addOnData) {
        try {
            const addOn = new AddOn(addOnData);
            const savedAddOn = await addOn.save();
            return await this.getAddOnById(savedAddOn._id);
        } catch (error) {
            throw new Error(`Error creating add-on: ${error.message}`);
        }
    }

    async updateAddOn(id, updateData) {
        try {
            const addOn = await AddOn.findByIdAndUpdate(
                id,
                { ...updateData, updatedAt: Date.now() },
                { new: true, runValidators: true }
            ).populate('compatibleProducts');

            if (!addOn) {
                throw new Error('Add-on not found');
            }
            return addOn;
        } catch (error) {
            throw new Error(`Error updating add-on: ${error.message}`);
        }
    }

    async deleteAddOn(id) {
        try {
            const addOn = await AddOn.findByIdAndDelete(id);
            if (!addOn) {
                throw new Error('Add-on not found');
            }
            return { message: 'Add-on deleted successfully' };
        } catch (error) {
            throw new Error(`Error deleting add-on: ${error.message}`);
        }
    }
}

module.exports = new AddOnService();