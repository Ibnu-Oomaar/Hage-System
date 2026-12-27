import AIRecommendation from '../schema/aiRecommendation.schema.js';

const RECOMMENDATION_UNAVAILABLE_MESSAGE = "No suitable faculty is currently available in HAGE's active Somaliland university records. Your assessment analysis is still available above.";

export async function createAssessmentRecommendation({
    studentId,
    assessmentResultId,
    analysis,
    riasecScores,
}) {
    const facultyById = new Map(
        analysis.faculties.map((faculty) => [faculty.facultyId, faculty])
    );
    const answerText = (category) => analysis.answersWithQuestions
        .filter((answer) => answer.section === category)
        .flatMap((answer) => [...answer.selectedAnswers, answer.writtenAnswer])
        .filter(Boolean)
        .map((value) => value.slice(0, 500))
        .filter((value, index, values) => values.indexOf(value) === index)
        .slice(0, 40);

    return AIRecommendation.create({
        student: studentId,
        assessmentResult: assessmentResultId,
        recommendedFaculties: analysis.recommendedFaculties,
        aiExplanation: analysis.recommendedFaculties.length
            ? analysis.recommendedFaculties.map((entry) => {
                const faculty = facultyById.get(entry.faculty.toString());
                return `${faculty?.name || 'Recommended faculty'}: ${entry.reason}`;
            }).join('\n\n').slice(0, 5000)
            : RECOMMENDATION_UNAVAILABLE_MESSAGE,
        basedOn: {
            interests: answerText('RIASEC'),
            academicStrengths: answerText('ACADEMIC_STRENGTH'),
            personalValues: answerText('PERSONAL_VALUES'),
            preferences: answerText('PREFERENCES'),
            riasecScores,
        },
        model: analysis.model,
        status: 'GENERATED',
    });
}
