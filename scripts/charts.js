let dailyTrendChart = null;
let ratingsChart = null;
let departmentChart = null;
let serviceTypeChart = null;
let ratingDistributionChart = null;
let feedbackTrendChart = null;

// Color palette for 12 distinct departments
const DEPARTMENT_COLORS = [
    '#1A56DB', '#4CAF50', '#FF9800', '#F44336', '#9C27B0',
    '#00BCD4', '#FFEB3B', '#795548', '#607D8B', '#E91E63',
    '#8BC34A', '#FF5722', '#009688', '#673AB7', '#3F51B5'
];

function renderDailyTrendChart(labels, data) {
    const ctx = document.getElementById('dailyTrendChart').getContext('2d');
    if (dailyTrendChart) {
        dailyTrendChart.destroy();
    }
    dailyTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Daily Customer Count',
                data,
                borderColor: '#1A56DB',
                backgroundColor: 'rgba(26, 86, 219, 0.2)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: true, position: 'top' }
            },
            scales: {
                x: { title: { display: true, text: 'Date' } },
                y: { title: { display: true, text: 'Customers' }, beginAtZero: true }
            }
        }
    });
}

function renderDepartmentChart(departments, counts) {
    const ctx = document.getElementById('departmentChart').getContext('2d');
    if (departmentChart) {
        departmentChart.destroy();
    }
    
    // Generate colors for each department
    const backgroundColors = departments.map((_, index) => 
        DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length]
    );

    departmentChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: departments,
            datasets: [{
                label: 'Number of Customers',
                data: counts,
                backgroundColor: backgroundColors,
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        font: { size: 11 },
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${value} customers (${percentage}%)`;
                        }
                    }
                },
                // This plugin shows the count on each pie slice
                datalabels: {
                    display: true,
                    formatter: (value, context) => {
                        return value;
                    },
                    color: '#fff',
                    font: {
                        weight: 'bold',
                        size: 11
                    },
                    textShadow: '1px 1px 2px rgba(0,0,0,0.8)'
                }
            },
            // Maintain aspect ratio for better visibility
            aspectRatio: 1.5
        },
        plugins: [ChartDataLabels] // Make sure to include ChartDataLabels plugin
    });
}

function renderServiceTypeChart(labels, data) {
    const ctx = document.getElementById('serviceTypeChart').getContext('2d');
    if (serviceTypeChart) {
        serviceTypeChart.destroy();
    }
    
    serviceTypeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Number of Requests',
                data: data,
                backgroundColor: '#1A56DB',
                borderColor: '#0d3a9c',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: true, position: 'top' },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Requests: ${context.raw}`;
                        }
                    }
                }
            },
            scales: {
                x: { 
                    title: { display: true, text: 'Service Type' },
                    ticks: { 
                        maxRotation: 45,
                        minRotation: 45
                    }
                },
                y: { 
                    title: { display: true, text: 'Number of Requests' }, 
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

function renderRatingDistributionChart(labels, data) {
    const ctx = document.getElementById('ratingDistributionChart').getContext('2d');
    if (ratingDistributionChart) {
        ratingDistributionChart.destroy();
    }
    
    const backgroundColors = ['#dc3545', '#fd7e14', '#20c997', '#198754'];
    
    ratingDistributionChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                label: 'Number of Ratings',
                data: data,
                backgroundColor: backgroundColors,
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${value} ratings (${percentage}%)`;
                        }
                    }
                },
                datalabels: {
                    display: true,
                    formatter: (value, context) => {
                        return value;
                    },
                    color: '#fff',
                    font: {
                        weight: 'bold',
                        size: 11
                    },
                    textShadow: '1px 1px 2px rgba(0,0,0,0.8)'
                }
            },
            aspectRatio: 1.5
        },
        plugins: [ChartDataLabels]
    });
}

function renderFeedbackTrendChart(labels, data) {
    const ctx = document.getElementById('feedbackTrendChart').getContext('2d');
    if (feedbackTrendChart) {
        feedbackTrendChart.destroy();
    }
    
    feedbackTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Feedback Rate %',
                data: data,
                borderColor: '#FF9800',
                backgroundColor: 'rgba(255, 152, 0, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: true, position: 'top' }
            },
            scales: {
                x: { title: { display: true, text: 'Date' } },
                y: { 
                    title: { display: true, text: 'Feedback Rate %' }, 
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            }
        }
    });
}

function renderRatingsChart(levels, ratingsData, canvasId = 'ratingsChart') {
    const ctx = document.getElementById(canvasId).getContext('2d');
    if (canvasId === 'ratingsChart' && ratingsChart) {
        ratingsChart.destroy();
    }
    const chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: levels,
            datasets: [
                {
                    label: 'Adequacy',
                    data: ratingsData.adequacy,
                    backgroundColor: '#1A56DB'
                },
                {
                    label: 'Ease',
                    data: ratingsData.ease,
                    backgroundColor: '#28a745'
                },
                {
                    label: 'Speed',
                    data: ratingsData.speed,
                    backgroundColor: '#dc3545'
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'top' }
            },
            scales: {
                x: { title: { display: true, text: 'Rating' } },
                y: { title: { display: true, text: 'Count' }, beginAtZero: true }
            }
        }
    });
    if (canvasId === 'ratingsChart') {
        ratingsChart = chart;
    }
}

// Real-time chart update functions
function updateAllCharts(entries) {
    if (!entries || entries.length === 0) return;
    
    // Update Daily Trend Chart
    const dailyData = entries.reduce((acc, entry) => {
        const date = entry.date || entry.visitDate;
        if (date) {
            acc[date] = (acc[date] || 0) + 1;
        }
        return acc;
    }, {});
    
    const dates = Object.keys(dailyData).sort();
    const dailyCounts = dates.map(date => dailyData[date]);
    renderDailyTrendChart(dates, dailyCounts);
    
    // Update Department Chart
    const departmentData = entries.reduce((acc, entry) => {
        const dept = entry.department || 'Unknown';
        acc[dept] = (acc[dept] || 0) + 1;
        return acc;
    }, {});
    
    const departments = Object.keys(departmentData);
    const deptCounts = departments.map(dept => departmentData[dept]);
    renderDepartmentChart(departments, deptCounts);
    
    // Update Service Type Chart
    const serviceData = entries.reduce((acc, entry) => {
        const reason = entry.reasonForVisit || 'Unknown';
        acc[reason] = (acc[reason] || 0) + 1;
        return acc;
    }, {});
    
    const topServices = Object.entries(serviceData)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8); // Top 8 services
    const serviceLabels = topServices.map(([service]) => service);
    const serviceCounts = topServices.map(([, count]) => count);
    renderServiceTypeChart(serviceLabels, serviceCounts);
    
    // Update Rating Distribution Chart
    const ratedEntries = entries.filter(entry => entry.serviceRating && !isNaN(entry.serviceRating));
    const ratingDist = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
    ratedEntries.forEach(entry => {
        const rating = parseInt(entry.serviceRating);
        if (rating >= 1 && rating <= 5) {
            ratingDist[rating]++;
        }
    });
    
    const ratingLabels = ['Poor (1)', 'Fair (2-3)', 'Good (4)', 'Excellent (5)'];
    const ratingData = [
        ratingDist[1],
        ratingDist[2] + ratingDist[3],
        ratingDist[4],
        ratingDist[5]
    ];
    renderRatingDistributionChart(ratingLabels, ratingData);
    
    // Update Feedback Trend Chart
    const feedbackByDate = {};
    entries.forEach(entry => {
        const date = entry.date || entry.visitDate;
        if (!date) return;
        if (!feedbackByDate[date]) {
            feedbackByDate[date] = { total: 0, rated: 0 };
        }
        feedbackByDate[date].total++;
        if (entry.serviceRating) {
            feedbackByDate[date].rated++;
        }
    });
    
    const feedbackDates = Object.keys(feedbackByDate).sort();
    const feedbackRates = feedbackDates.map(date => {
        const data = feedbackByDate[date];
        return Math.round((data.rated / data.total) * 100);
    });
    renderFeedbackTrendChart(feedbackDates, feedbackRates);
}

// Initialize real-time listener for Firestore updates
function initializeRealTimeCharts() {
    return db.collection('customerEntries').onSnapshot((snapshot) => {
        const entries = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        updateAllCharts(entries);
    }, (error) => {
        console.error('Error in real-time listener:', error);
    });
}

// Call this when the dashboard loads
auth.onAuthStateChanged(user => {
    if (user) {
        // Initialize real-time charts after a short delay to ensure DOM is ready
        setTimeout(() => {
            initializeRealTimeCharts();
        }, 1000);
    }
});