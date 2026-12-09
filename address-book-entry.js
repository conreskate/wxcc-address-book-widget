async function addAddressBookEntry({
    ani,
    accessToken,
    orgId,
    dataCenter,
    addressBookId
}) {
    // Validate required parameters
    if (!ani || !accessToken || !orgId ||
        !dataCenter || !addressBookId) {
        throw new Error("Missing required parameters.");
    }

    // Normalize the calling number
    let callingNumber = String(ani).replace(/\D/g, "");

    // Remove leading 1 for North American numbers
    if (
        callingNumber.length === 11 &&
        callingNumber.startsWith("1")
    ) {
        callingNumber = callingNumber.substring(1);
    }

    if (!callingNumber) {
        throw new Error("Invalid calling number.");
    }

    // Construct the API URL
    const url =
        `https://api.wxcc-${dataCenter}.cisco.com` +
        `/organization/${encodeURIComponent(orgId)}` +
        `/address-book/${encodeURIComponent(addressBookId)}/entry`;

    // Construct the request body
    const body = {
        name: callingNumber,
        number: callingNumber
    };

    // Execute the API request
    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        throw new Error(
            `Address book API failed: HTTP ${response.status}`
        );
    }

    return {
        success: true,
        number: callingNumber
    };
}
