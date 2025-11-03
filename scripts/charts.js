let dailyTrendChart = null;
let ratingsChart = null;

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

function renderRatingsChart(levels, ratingsData, canvasId = 'ratingsChart') {
    const ctx = document.getElementById(canvasId).getContext('2d');
    if (canvasId === 'ratingsChart' && ratingsChart) {
        ratingsChart.destroy();
    } else if (canvasId === 'reportRatingsChart' && reportRatingsChart) {
        reportRatingsChart.destroy();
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
    } else if (canvasId === 'reportRatingsChart') {
        reportRatingsChart = chart;
    }
}