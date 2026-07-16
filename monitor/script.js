console.log("=== Script.js loaded ===");

const MAX_DATA_POINTS = 20;
let responseChart = null;

async function loadStatus() {
    console.log("loadStatus() called");
    try {
        // Timestamp to prevent caching
        const response = await fetch(`/api/status?t=${Date.now()}`);
        const services = await response.json();
        
        if (services.length === 0) {
            console.warn("No services received!");
            return;
        }
        
        updateTable(services);
        updateChart(services);
    } catch (error) {
        console.error("Error in loadStatus:", error);
    }
}

function updateTable(services) {
    const tbody = document.getElementById('table-body');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    services.forEach((service) => {
        const row = document.createElement('tr');
        const statusClass = service.status === 'up' ? 'status-up' : 'status-down';
        
        // Trashcan
        row.innerHTML = `
            <td>${service.name}</td>
            <td class="${statusClass}">${service.status.toUpperCase()}</td>
            <td>${service.response_time_ms > 0 ? service.response_time_ms : '–'}</td>
            <td>${new Date(service.last_checked).toLocaleTimeString()}</td>
            <td><button class="delete-btn" data-url="${service.url}" title="Delete">🗑️</button></td>
        `;
        tbody.appendChild(row);
    });
}

function updateChart(services) {
    const canvas = document.getElementById('responseTimeChart');
    if (!canvas) return;
    
    if (!responseChart) {
        const ctx = canvas.getContext('2d');
        const datasets = services.map((service, index) => ({
            label: service.name,
            data: [],
            borderColor: `hsl(${index * 60}, 70%, 55%)`,
            backgroundColor: `hsl(${index * 60}, 70%, 55%, 0.2)`,
            pointBackgroundColor: `hsl(${index * 60}, 70%, 55%)`,
            pointBorderColor: `hsl(${index * 60}, 70%, 55%)`,
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.3,
            fill: false
        }));

        responseChart = new Chart(ctx, {
            type: 'line',
            data: { labels: [], datasets: datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { 
                        beginAtZero: true, 
                        title: { display: true, text: 'Response Time (ms)', color: '#8b949e' },
                        grid: { color: '#30363d' }, 
                        ticks: { color: '#8b949e' } 
                    },
                    x: { 
                        title: { display: true, text: 'Time', color: '#8b949e' },
                        grid: { color: '#30363d' }, 
                        ticks: { color: '#8b949e' } 
                    }
                },
                plugins: { 
                    legend: { 
                        position: 'top',
                        labels: {
                            color: '#e6edf3',
                            usePointStyle: true,
                            pointStyle: 'rect',
                            boxWidth: 30,
                            padding: 20
                        }
                    },
                    tooltip: {
                        backgroundColor: '#161b22',
                        titleColor: '#e6edf3',
                        bodyColor: '#e6edf3',
                        borderColor: '#30363d',
                        borderWidth: 1,
                        padding: 10,
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) label += ': ';
                                if (context.parsed.y === null) {
                                    label += 'Down';
                                } else {
                                    label += context.parsed.y + ' ms';
                                }
                                return label;
                            }
                        }
                    } 
                }
            }
        });
    }

    const timeLabel = new Date(services[0].last_checked).toLocaleTimeString();
    responseChart.data.labels.push(timeLabel);

    services.forEach(service => {
        const dataset = responseChart.data.datasets.find(d => d.label === service.name);
        if (dataset) {
            dataset.data.push(service.response_time_ms > 0 ? service.response_time_ms : null);
        }
    });

    if (responseChart.data.labels.length > MAX_DATA_POINTS) {
        responseChart.data.labels.shift();
        responseChart.data.datasets.forEach(dataset => dataset.data.shift());
    }

    responseChart.update();
}

// Form submission
const form = document.getElementById('add-target-form');
if (form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('target-name').value.trim();
        const url = document.getElementById('target-url').value.trim();
        const msgEl = document.getElementById('form-message');
        const submitBtn = form.querySelector('button[type="submit"]');
        
        // Disable add button while processing
        submitBtn.disabled = true;
        submitBtn.textContent = 'Adding...';

        try {
            const response = await fetch('/api/targets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, url })
            });
            const data = await response.json();
            msgEl.textContent = data.message;
            msgEl.style.color = data.success ? '#2ea043' : '#f85149';

            if (data.success) {
                // Clear the form
                document.getElementById('target-name').value = '';
                document.getElementById('target-url').value = '';
                
                // Immediately refresh the data
                await loadStatus();
                
                // Clear success message after 3 seconds
                setTimeout(() => { msgEl.textContent = ''; }, 3000);
            }
        } catch (error) {
            msgEl.textContent = 'Failed to connect to server.';
            msgEl.style.color = '#f85149';
        } finally {
            // Re-enable button
            submitBtn.disabled = false;
            submitBtn.textContent = 'Add';
        }
    });
}

// Handle delete button
document.getElementById('table-body').addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-btn')) {
        const url = e.target.getAttribute('data-url');
        await deleteTarget(url);
    }
});

async function deleteTarget(url) {
    if (!confirm('Are you sure you want to stop monitoring this API?')) {
        return;
    }

    try {
        const response = await fetch('/api/targets', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: url })
        });
        
        const data = await response.json();
        
        if (data.success) {
            loadStatus();
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('Error deleting target:', error);
        alert('Failed to delete target.');
    }
}

// Initial load
loadStatus();

// Auto-refresh every 30 seconds
setInterval(loadStatus, 30000);