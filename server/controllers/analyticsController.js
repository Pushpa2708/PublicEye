const Report = require('../models/Report');

const statuses = ['Reported', 'Assigned', 'In Progress', 'Resolved'];

async function getAnalytics(req, res, next) {
  try {
    const [totalReports, statusCounts, categoryBreakdown, hotspots] = await Promise.all([
      Report.countDocuments(),
      Report.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Report.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } }
      ]),
      Report.aggregate([
        {
          $group: {
            _id: {
              lat: { $round: ['$location.lat', 3] },
              lng: { $round: ['$location.lng', 3] }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 100 },
        { $project: { _id: 0, lat: '$_id.lat', lng: '$_id.lng', count: 1 } }
      ])
    ]);

    const countsByStatus = Object.fromEntries(statuses.map((status) => [status, 0]));
    for (const item of statusCounts) countsByStatus[item._id] = item.count;

    return res.json({
      totalReports,
      countsByStatus,
      categoryBreakdown,
      hotspots
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getAnalytics };
