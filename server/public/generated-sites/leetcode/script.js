// Tab functionality
document.addEventListener('DOMContentLoaded', () => {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons and panes
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabPanes.forEach(pane => pane.classList.remove('active'));

            // Add active class to the clicked button
            button.classList.add('active');

            // Get the target tab pane ID from the data-tab attribute
            const targetTab = button.dataset.tab;
            const activePane = document.getElementById(targetTab);

            // Add active class to the corresponding tab pane
            if (activePane) {
                activePane.classList.add('active');
            }
        });
    });
});
